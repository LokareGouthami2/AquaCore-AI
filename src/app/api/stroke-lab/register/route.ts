import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { strokeLabQueue } from "@/lib/stroke-lab/queue";
import { ProcessingStatus } from "@prisma/client";

export const runtime = "nodejs";
// Analysis (a Render round-trip that may include a cold-start wake-up, plus
// the actual MediaPipe processing) runs in the background via
// strokeLabQueue's after() call, within this same function invocation —
// give it real headroom instead of the platform default.
export const maxDuration = 300;

/**
 * Step 2 of the upload flow: the browser has already uploaded the video
 * bytes directly to Vercel Blob (see /api/stroke-lab/upload) — the video
 * never passes through this server. This route just records the resulting
 * blob URL as a StrokeLabVideo and kicks off analysis.
 */
export async function POST(request: Request) {
  if (process.env.PUBLIC_DEMO === "true") {
    return NextResponse.json({ error: "File uploads are disabled in the public demo. Use fictional sample records only." }, { status: 403 });
  }

  try {
    const user = await requireCoachApi();
    const body = await request.json();
    const { studentId, event, blobUrl } = body as { studentId?: string; event?: string; blobUrl?: string };

    if (typeof studentId !== "string" || !studentId) return NextResponse.json({ error: "studentId is required." }, { status: 400 });
    if (typeof event !== "string" || !event) return NextResponse.json({ error: "event is required." }, { status: 400 });
    if (typeof blobUrl !== "string" || !blobUrl) return NextResponse.json({ error: "blobUrl is required." }, { status: 400 });

    const video = await prisma.strokeLabVideo.create({
      data: {
        studentId,
        event,
        storageUrl: blobUrl,
        processingStatus: ProcessingStatus.PENDING,
        uploadedByUserId: user.id,
      },
    });

    await strokeLabQueue.enqueue({ videoId: video.id });

    return NextResponse.json({ videoId: video.id });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    console.error(err);
    return NextResponse.json({ error: "Failed to register the uploaded video." }, { status: 500 });
  }
}
