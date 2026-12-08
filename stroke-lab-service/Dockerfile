FROM python:3.11-slim

WORKDIR /app

# libegl1/libgles2 aren't optional here — MediaPipe's Tasks API (used for
# pose estimation) probes for GPU/EGL support even when it ends up running
# on CPU, and crashes with "libEGL.so.1: cannot open shared object file" on
# a headless Linux image without them. libgl1/libglib2.0-0 are OpenCV's
# runtime deps.
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 libegl1 libgles2 libglib2.0-0 ffmpeg curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Download the pose landmarker model once at build time, not per-request —
# "lite" is the right tradeoff for a free/low-resource host; swap to
# pose_landmarker_full.task for better accuracy if the host has room.
RUN mkdir -p models && \
    curl -fsSL -o models/pose_landmarker.task \
    https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task

COPY . .

EXPOSE 8000
# Shell form (not exec form) so $PORT expands — Render (and similar
# platforms) assign the port at runtime via this env var; falls back to
# 8000 for local/docker-compose use where it's never set.
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
