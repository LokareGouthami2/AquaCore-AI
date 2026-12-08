import { prisma } from "@/lib/prisma";
import { readJson } from "@/lib/storage";
import { keyFromUrl } from "@/lib/storage";

export interface LandmarkFrame {
  frame: number;
  tSec: number;
  points: Record<string, { x: number; y: number; z: number; visibility?: number }>;
}

export async function getVideoDetail(videoId: string) {
  const video = await prisma.strokeLabVideo.findUnique({
    where: { id: videoId },
    include: {
      student: { select: { id: true, name: true, studentCode: true } },
      analysis: { include: { faults: { include: { taggedBy: { select: { name: true } }, correction: true }, orderBy: { timestampInVideo: "asc" } } } },
    },
  });
  if (!video) return null;

  let landmarks: LandmarkFrame[] = [];
  if (video.analysis?.landmarkDataUrl) {
    try {
      landmarks = await readJson<LandmarkFrame[]>(keyFromUrl(video.analysis.landmarkDataUrl));
    } catch {
      landmarks = [];
    }
  }

  return { video, landmarks };
}

/** For the before/after comparison picker: other DONE videos for the same student. */
export async function getComparableVideos(studentId: string, excludeVideoId?: string) {
  return prisma.strokeLabVideo.findMany({
    where: { studentId, processingStatus: "DONE", ...(excludeVideoId ? { id: { not: excludeVideoId } } : {}) },
    include: { analysis: true },
    orderBy: { uploadedAt: "desc" },
  });
}
