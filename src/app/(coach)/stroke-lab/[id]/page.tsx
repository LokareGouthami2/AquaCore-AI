import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { VideoDetailClient } from "./video-detail-client";

export const dynamic = "force-dynamic";

export default async function StrokeLabVideoPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  const video = await prisma.strokeLabVideo.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, name: true, studentCode: true } },
      analysis: { include: { faults: { orderBy: { timestampInVideo: "asc" } } } },
    },
  });
  if (!video) notFound();

  return <VideoDetailClient video={video} />;
}
