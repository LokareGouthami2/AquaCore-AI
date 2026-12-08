import { prisma } from "@/lib/prisma";
import { getFile, keyFromUrl, putJson } from "@/lib/storage";
import { ProcessingStatus } from "@prisma/client";

const SERVICE_URL = process.env.STROKELAB_SERVICE_URL ?? "http://localhost:8000";

interface AnalyzeResponse {
  durationSeconds: number;
  frameRate: number;
  frameCount: number;
  metrics: {
    strokeTempoHz: number | null;
    bodyRollDeg: number | null;
    breathingRatePerMin: number | null;
    recoverySymmetryPct: number | null;
  };
  landmarks: unknown[];
  notes: string[];
}

type JobStatus =
  | { status: "processing" }
  | { status: "done"; result: AnalyzeResponse }
  | { status: "failed"; error: string };

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 280_000; // stays under this route's 300s maxDuration

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * StrokeLab's /analyze is submit-and-poll, not a single blocking request —
 * Render's free tier enforces a hard ~15s request timeout, well under how
 * long real pose-estimation work takes. See stroke-lab-service/main.py.
 */
async function runAnalysis(buffer: Buffer): Promise<AnalyzeResponse> {
  const blob = new Blob([new Uint8Array(buffer)]);
  const form = new FormData();
  form.append("file", blob, "video.mp4");

  const submitRes = await fetch(`${SERVICE_URL}/analyze`, { method: "POST", body: form });
  if (!submitRes.ok) {
    throw new Error(`StrokeLab service returned ${submitRes.status}: ${await submitRes.text()}`);
  }
  const { jobId } = (await submitRes.json()) as { jobId: string };

  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
    const statusRes = await fetch(`${SERVICE_URL}/analyze/${jobId}`);
    if (!statusRes.ok) {
      throw new Error(`StrokeLab service returned ${statusRes.status} while checking job status: ${await statusRes.text()}`);
    }
    const job = (await statusRes.json()) as JobStatus;
    if (job.status === "done") return job.result;
    if (job.status === "failed") throw new Error(`StrokeLab analysis failed: ${job.error}`);
    // still "processing" — keep polling
  }
  throw new Error("StrokeLab analysis timed out — the clip may be too long for the current free-tier processing limits.");
}

/** Sends a stored video to the Python MediaPipe microservice and persists the result. */
export async function analyzeStrokeLabVideo(videoId: string) {
  const video = await prisma.strokeLabVideo.findUniqueOrThrow({ where: { id: videoId } });

  await prisma.strokeLabVideo.update({
    where: { id: videoId },
    data: { processingStatus: ProcessingStatus.PROCESSING },
  });

  try {
    const buffer = await getFile(keyFromUrl(video.storageUrl));
    const result = await runAnalysis(buffer);

    const landmarkStored = await putJson("stroke-lab/landmarks", result.landmarks);

    await prisma.strokeLabAnalysis.create({
      data: {
        videoId,
        strokeTempoHz: result.metrics.strokeTempoHz ?? undefined,
        bodyRollDeg: result.metrics.bodyRollDeg ?? undefined,
        breathingRatePerMin: result.metrics.breathingRatePerMin ?? undefined,
        recoverySymmetryPct: result.metrics.recoverySymmetryPct ?? undefined,
        landmarkDataUrl: landmarkStored.url,
        frameCount: result.frameCount,
      },
    });

    await prisma.strokeLabVideo.update({
      where: { id: videoId },
      data: {
        processingStatus: ProcessingStatus.DONE,
        durationSeconds: result.durationSeconds,
        frameRate: result.frameRate,
      },
    });
  } catch (err) {
    console.error(`StrokeLab analysis failed for video ${videoId}:`, err);
    await prisma.strokeLabVideo.update({
      where: { id: videoId },
      data: {
        processingStatus: ProcessingStatus.FAILED,
        processingError: err instanceof Error ? err.message : String(err),
      },
    });
  }
}
