import { prisma } from "@/lib/prisma";
import { CompareClient } from "./compare-client";

export const dynamic = "force-dynamic";

export default async function StrokeLabComparePage() {
  const videos = await prisma.strokeLabVideo.findMany({
    where: { processingStatus: "DONE" },
    orderBy: { uploadedAt: "desc" },
    include: { student: { select: { id: true, name: true } }, analysis: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Before / After Comparison</h2>
        <p className="text-sm text-muted-foreground">Pick two videos for the same student + stroke to see the metric deltas alongside any correction applied in between.</p>
      </div>
      <CompareClient videos={videos} />
    </div>
  );
}
