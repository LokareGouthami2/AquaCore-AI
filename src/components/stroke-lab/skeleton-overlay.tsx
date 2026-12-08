"use client";

import { useEffect, useRef } from "react";

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
  v: number;
}
export interface LandmarkFrame {
  frame: number;
  tSec: number;
  points: Record<string, LandmarkPoint>;
}

// A pragmatic subset of MediaPipe Pose's 33 landmarks, connected the way a
// coach would expect to see a swimmer's skeleton — not the full face mesh.
const CONNECTIONS: [string, string][] = [
  ["left_shoulder", "right_shoulder"],
  ["left_shoulder", "left_elbow"],
  ["left_elbow", "left_wrist"],
  ["right_shoulder", "right_elbow"],
  ["right_elbow", "right_wrist"],
  ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"],
  ["left_hip", "right_hip"],
  ["left_hip", "left_knee"],
  ["left_knee", "left_ankle"],
  ["right_hip", "right_knee"],
  ["right_knee", "right_ankle"],
  ["nose", "left_shoulder"],
  ["nose", "right_shoulder"],
];

/** Finds the landmark frame closest to the given video time. */
function nearestFrame(frames: LandmarkFrame[], tSec: number): LandmarkFrame | undefined {
  if (frames.length === 0) return undefined;
  // frames are ordered by tSec — binary search would be nicer, but a linear
  // scan is plenty fast for a few hundred sampled frames.
  let best = frames[0];
  let bestDiff = Math.abs(frames[0].tSec - tSec);
  for (const f of frames) {
    const diff = Math.abs(f.tSec - tSec);
    if (diff < bestDiff) {
      best = f;
      bestDiff = diff;
    }
  }
  return best;
}

export function SkeletonOverlay({
  videoRef,
  landmarks,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  landmarks: LandmarkFrame[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || landmarks.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function draw() {
      if (!video || !canvas || !ctx) return;
      const { clientWidth, clientHeight } = video;
      if (canvas.width !== clientWidth) canvas.width = clientWidth;
      if (canvas.height !== clientHeight) canvas.height = clientHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const frame = nearestFrame(landmarks, video.currentTime);
      if (frame) {
        ctx.strokeStyle = "oklch(0.78 0.17 155)";
        ctx.lineWidth = 3;
        ctx.fillStyle = "oklch(0.9 0.15 85)";

        for (const [a, b] of CONNECTIONS) {
          const pa = frame.points[a];
          const pb = frame.points[b];
          if (!pa || !pb) continue;
          ctx.beginPath();
          ctx.moveTo(pa.x * canvas.width, pa.y * canvas.height);
          ctx.lineTo(pb.x * canvas.width, pb.y * canvas.height);
          ctx.stroke();
        }
        for (const p of Object.values(frame.points)) {
          if (p.v < 0.3) continue;
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    }

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [videoRef, landmarks]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />;
}
