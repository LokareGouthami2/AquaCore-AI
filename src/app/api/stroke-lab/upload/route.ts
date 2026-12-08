import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";

export const runtime = "nodejs";

const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/x-msvideo", "video/webm"];
const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200MB — generous for a technique clip

/**
 * Issues a short-lived token so the browser can upload a video straight to
 * Vercel Blob storage, never through this server. This matters because
 * Vercel serverless functions reject any request body over 4.5MB outright
 * (FUNCTION_PAYLOAD_TOO_LARGE) — every real swim video is well past that,
 * which is exactly why uploads were failing before this file changed. See
 * upload-video-dialog.tsx for the client half, and /api/stroke-lab/register
 * for what happens once the direct upload finishes.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (process.env.PUBLIC_DEMO === "true") {
    return NextResponse.json({ error: "File uploads are disabled in the public demo. Use fictional sample records only." }, { status: 403 });
  }

  try {
    await requireCoachApi();
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ALLOWED_VIDEO_TYPES,
        maximumSizeInBytes: MAX_VIDEO_BYTES,
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {
        // Nothing to do here on purpose — the client registers the video
        // (creates the StrokeLabVideo row and starts analysis) itself via
        // /api/stroke-lab/register right after upload() resolves, instead
        // of waiting on this webhook. Vercel can't reach this webhook at
        // all during local development, so business logic can't depend on it.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 400 }, // handleUpload retries the webhook path on non-200; 400 is correct here.
    );
  }
}
