import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Polled by the video detail page while processingStatus is PENDING/PROCESSING. */
export async function GET(_request: Request, segmentData: { params: Promise<{ id: string }> }) {
  try {
    await requireCoachApi();
    const { id } = await segmentData.params;
    const video = await prisma.strokeLabVideo.findUnique({
      where: { id },
      include: { analysis: true },
    });
    if (!video) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ video });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Failed to fetch video." }, { status: 500 });
  }
}
