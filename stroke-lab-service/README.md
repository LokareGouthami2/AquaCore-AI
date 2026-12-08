# AquaCore StrokeLab service

Python FastAPI microservice that runs MediaPipe Pose over an uploaded swim
video and returns computed technique metrics + a per-frame landmark stream
for the skeleton overlay.

## Run locally (no Docker)

```bash
cd stroke-lab-service
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt

# one-time: download the pose landmarker model (~6MB) — Docker does this
# automatically at build time (see Dockerfile); for local dev it's a
# separate manual step since it's not committed to the repo.
mkdir models
curl -o models/pose_landmarker.task https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task

uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Then set `STROKELAB_SERVICE_URL=http://localhost:8000` in the Next.js app's
`.env` (this is already the default in `.env.example`).

**Note on the API used:** this runs on MediaPipe's current Tasks API
(`mediapipe.tasks`), pinned to `mediapipe==1.0.1` — the first release with
an official Linux ARM64 wheel, which matters if you deploy to an ARM host
(e.g. Oracle Cloud's free tier). The older `mp.solutions.pose` API was
removed in mediapipe 0.10.31+, so don't downgrade below 1.0.1 without also
reverting main.py.

## Run via docker-compose

`docker compose up stroke-lab` (or `docker compose up` to bring up
Postgres + Redis + this service together).

## API

- `GET /health` — liveness check.
- `POST /analyze` — multipart form upload, field name `file`. Returns
  `{ durationSeconds, frameRate, frameCount, metrics, landmarks, notes }`.
