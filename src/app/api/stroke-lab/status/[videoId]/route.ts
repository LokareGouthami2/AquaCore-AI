import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { requirePermission, ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ videoId: string }> }) {
  try {
    const user = await getSessionUser();
    requirePermission(user, "STROKELAB_WRITE");
    const { videoId } = await params;

    const video = await prisma.strokeLabVideo.findUnique({ where: { id: videoId }, select: { processingStatus: true, processingError: true } });
    if (!video) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(video);
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
