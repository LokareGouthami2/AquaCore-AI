"""
AquaCore StrokeLab — pose estimation microservice.

Runs MediaPipe Pose over a swim technique video and derives a small set of
technique metrics from the landmark stream. This is a real computer-vision
pipeline, not a mock — but it is important to be explicit about what it
actually is: 2D single-camera pose estimation. Angle, tempo, and symmetry
estimates can be thrown off by camera angle, frame rate, water refraction,
and occlusion (an arm underwater, splashes obscuring the head, etc). These
numbers are decision support for the coach, not ground truth — the coach
tags faults and makes the final technical call, never the model.

Why a separate Python service: MediaPipe's full pose-estimation stack has
no first-class Node.js equivalent, so this runs as its own FastAPI service
that the Next.js backend calls over HTTP.

Why /analyze is async (submit + poll, not a single blocking request): the
free tier of Render (where this runs) enforces a hard ~15s request timeout
at the platform's own proxy — a real technique clip takes noticeably
longer than that to run through pose estimation on a free instance's
limited CPU. POST /analyze returns a jobId almost immediately (after just
saving the upload to disk); the actual analysis runs in a background
thread, polled via GET /analyze/{jobId}. See lib/stroke-lab/analyze.ts on
the Next.js side for the polling loop.

API note: this uses MediaPipe's current Tasks API (`mediapipe.tasks`), not
the older `mp.solutions.pose` Solutions API — Solutions was removed in
mediapipe 0.10.31+, and only the Tasks-API-era releases (1.0.1+) ship an
official Linux ARM64 wheel, which this service needs to run on an
ARM-based host (e.g. Oracle Cloud's Always Free tier). The pose landmarker
model file is downloaded once at image build time (see Dockerfile), not at
request time.
"""
import math
import os
import tempfile
import threading
import time
import uuid
from typing import Optional

import cv2
import mediapipe as mp
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import PoseLandmarker, PoseLandmarkerOptions, RunningMode
from pydantic import BaseModel

app = FastAPI(title="AquaCore StrokeLab Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Standard 33-point BlazePose topology — index order is stable across both
# the old Solutions API and the current Tasks API (same underlying model
# family), but the Tasks API's landmark objects are positional (no .name
# attribute), so we keep our own name list to label them.
LANDMARK_NAMES = [
    "nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye", "right_eye_outer",
    "left_ear", "right_ear", "mouth_left", "mouth_right", "left_shoulder", "right_shoulder", "left_elbow",
    "right_elbow", "left_wrist", "right_wrist", "left_pinky", "right_pinky", "left_index", "right_index",
    "left_thumb", "right_thumb", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle",
    "left_heel", "right_heel", "left_foot_index", "right_foot_index",
]

MODEL_PATH = os.environ.get("POSE_MODEL_PATH", os.path.join(os.path.dirname(__file__), "models", "pose_landmarker.task"))

# Analysis is capped so a demo-length clip processes in a reasonable time
# rather than minutes: we sample at TARGET_SAMPLE_FPS and stop after
# MAX_FRAMES. Frames are also downscaled before pose detection — landmark
# coordinates MediaPipe returns are already normalized (0-1), so this has
# no effect on the output format, only on how much CPU each frame costs
# (meaningful on a free-tier host with a fraction of a CPU core).
TARGET_SAMPLE_FPS = 10
MAX_FRAMES = 300  # ~30s of analysis at 10fps
MAX_FRAME_WIDTH = 480

# In-memory job store. A single Render free-tier instance runs one process,
# so this is safe without an external queue — jobs just don't survive a
# restart, which is fine (the client re-uploads / re-triggers on failure).
JOBS: dict[str, dict] = {}


class Metrics(BaseModel):
    strokeTempoHz: Optional[float]
    bodyRollDeg: Optional[float]
    breathingRatePerMin: Optional[float]
    recoverySymmetryPct: Optional[float]


class AnalyzeResponse(BaseModel):
    durationSeconds: float
    frameRate: float
    frameCount: int
    metrics: Metrics
    landmarks: list
    notes: list[str]


def _count_cycles(signal: np.ndarray) -> int:
    """Very small peak counter: counts local maxima above the signal's mean
    that are separated by at least 3 samples, as a proxy for stroke/breath
    cycles. Deliberately simple — this is a heuristic, not a spectral
    estimator, and is documented as such to the coach in the UI."""
    if len(signal) < 5:
        return 0
    mean = float(np.mean(signal))
    peaks = 0
    last_peak_idx = -10
    for i in range(1, len(signal) - 1):
        if signal[i] > mean and signal[i] > signal[i - 1] and signal[i] >= signal[i + 1]:
            if i - last_peak_idx >= 3:
                peaks += 1
                last_peak_idx = i
    return peaks


def _angle_deg(p1, p2) -> float:
    return math.degrees(math.atan2(p2["y"] - p1["y"], p2["x"] - p1["x"]))


def _run_analysis(tmp_path: str) -> AnalyzeResponse:
    cap = cv2.VideoCapture(tmp_path)
    if not cap.isOpened():
        raise ValueError("Could not open video file")

    try:
        source_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        duration = total_frames / source_fps if source_fps > 0 else 0.0

        sample_every_n = max(1, round(source_fps / TARGET_SAMPLE_FPS))

        landmarks_out = []
        left_wrist_y, right_wrist_y = [], []
        shoulder_angles = []
        nose_x_dev = []
        timestamps = []

        start_time = time.time()
        frame_idx = 0
        sampled = 0

        options = PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=MODEL_PATH),
            running_mode=RunningMode.VIDEO,
            num_poses=1,
            min_pose_detection_confidence=0.4,
        )

        with PoseLandmarker.create_from_options(options) as landmarker:
            while cap.isOpened() and sampled < MAX_FRAMES:
                ok, frame = cap.read()
                if not ok:
                    break
                if frame_idx % sample_every_n != 0:
                    frame_idx += 1
                    continue

                if frame.shape[1] > MAX_FRAME_WIDTH:
                    scale = MAX_FRAME_WIDTH / frame.shape[1]
                    frame = cv2.resize(frame, (MAX_FRAME_WIDTH, round(frame.shape[0] * scale)), interpolation=cv2.INTER_AREA)

                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                t_sec = frame_idx / source_fps
                result = landmarker.detect_for_video(mp_image, int(t_sec * 1000))

                if result.pose_landmarks:
                    person = result.pose_landmarks[0]  # num_poses=1, so at most one
                    points = {}
                    for name, lm in zip(LANDMARK_NAMES, person):
                        points[name] = {"x": round(lm.x, 4), "y": round(lm.y, 4), "z": round(lm.z, 4), "v": round(lm.visibility, 3)}

                    landmarks_out.append({"frame": sampled, "tSec": round(t_sec, 3), "points": points})

                    if "left_wrist" in points:
                        left_wrist_y.append(points["left_wrist"]["y"])
                    if "right_wrist" in points:
                        right_wrist_y.append(points["right_wrist"]["y"])
                    if "left_shoulder" in points and "right_shoulder" in points:
                        shoulder_angles.append(_angle_deg(points["left_shoulder"], points["right_shoulder"]))
                    if "nose" in points and "left_shoulder" in points and "right_shoulder" in points:
                        mid_x = (points["left_shoulder"]["x"] + points["right_shoulder"]["x"]) / 2
                        nose_x_dev.append(points["nose"]["x"] - mid_x)

                    timestamps.append(t_sec)

                frame_idx += 1
                sampled += 1
    finally:
        cap.release()

    analyzed_duration = (timestamps[-1] - timestamps[0]) if len(timestamps) >= 2 else duration

    notes = [
        "Estimated from 2D single-camera pose landmarks (MediaPipe Pose) — treat as decision support, not ground truth.",
        f"Analyzed {len(landmarks_out)} sampled frames at ~{TARGET_SAMPLE_FPS}fps (source video: {source_fps:.1f}fps, {duration:.1f}s).",
    ]

    # Stroke tempo: average of left+right wrist cycle counts over the analyzed window.
    stroke_tempo_hz = None
    if analyzed_duration > 0:
        left_cycles = _count_cycles(np.array(left_wrist_y)) if left_wrist_y else 0
        right_cycles = _count_cycles(np.array(right_wrist_y)) if right_wrist_y else 0
        if left_cycles or right_cycles:
            avg_cycles = (left_cycles + right_cycles) / (2 if (left_cycles and right_cycles) else 1)
            stroke_tempo_hz = round(avg_cycles / analyzed_duration, 2)

    # Body roll: peak-to-peak swing of the shoulder-line angle.
    body_roll_deg = None
    if shoulder_angles:
        body_roll_deg = round(float(np.percentile(shoulder_angles, 95) - np.percentile(shoulder_angles, 5)), 1)

    # Breathing rate: cycle count of head lateral deviation, scaled to per-minute.
    breathing_rate = None
    if analyzed_duration > 0 and nose_x_dev:
        breath_cycles = _count_cycles(np.array(nose_x_dev))
        breathing_rate = round((breath_cycles / analyzed_duration) * 60, 1)

    # Recovery symmetry: compare L/R wrist vertical amplitude as a proxy for
    # how evenly each arm executes its recovery phase.
    recovery_symmetry_pct = None
    if left_wrist_y and right_wrist_y:
        amp_l = float(np.percentile(left_wrist_y, 95) - np.percentile(left_wrist_y, 5))
        amp_r = float(np.percentile(right_wrist_y, 95) - np.percentile(right_wrist_y, 5))
        if max(amp_l, amp_r) > 0:
            recovery_symmetry_pct = round(100 * (1 - abs(amp_l - amp_r) / max(amp_l, amp_r)), 1)

    if time.time() - start_time > 60:
        notes.append("Analysis took longer than expected — consider trimming the clip for faster turnaround.")

    return AnalyzeResponse(
        durationSeconds=round(duration, 2),
        frameRate=round(source_fps, 2),
        frameCount=len(landmarks_out),
        metrics=Metrics(
            strokeTempoHz=stroke_tempo_hz,
            bodyRollDeg=body_roll_deg,
            breathingRatePerMin=breathing_rate,
            recoverySymmetryPct=recovery_symmetry_pct,
        ),
        landmarks=landmarks_out,
        notes=notes,
    )


def _process_job(job_id: str, tmp_path: str) -> None:
    try:
        result = _run_analysis(tmp_path)
        JOBS[job_id] = {"status": "done", "result": result.model_dump()}
    except Exception as e:  # noqa: BLE001 — deliberately broad: any failure here must reach the job record, not crash a bare background thread silently.
        JOBS[job_id] = {"status": "failed", "error": str(e)}
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


@app.get("/health")
def health():
    return {"status": "ok", "modelPresent": os.path.exists(MODEL_PATH)}


@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    """Saves the upload and hands it to a background thread, returning a
    jobId almost immediately — see the module docstring for why this can't
    be a single blocking request on Render's free tier. Poll the result via
    GET /analyze/{jobId}."""
    if not file.filename:
        raise HTTPException(400, "No file provided")
    if not os.path.exists(MODEL_PATH):
        raise HTTPException(500, f"Pose landmarker model not found at {MODEL_PATH} — see Dockerfile / README for the download step.")

    suffix = "." + file.filename.rsplit(".", 1)[-1] if "." in file.filename else ".mp4"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    job_id = uuid.uuid4().hex
    JOBS[job_id] = {"status": "processing"}
    threading.Thread(target=_process_job, args=(job_id, tmp_path), daemon=True).start()

    return {"jobId": job_id}


@app.get("/analyze/{job_id}")
def analyze_status(job_id: str):
    job = JOBS.get(job_id)
    if job is None:
        raise HTTPException(404, "Job not found")
    return job
