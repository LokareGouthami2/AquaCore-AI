import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { Video, Upload } from "lucide-react";

const STATUS_VARIANT: Record<string, "outline" | "warn" | "good" | "alert"> = {
  PENDING: "outline",
  PROCESSING: "warn",
  DONE: "good",
  FAILED: "alert",
};

export async function StrokeLabTab({ studentId }: { studentId: string }) {
  const videos = await prisma.strokeLabVideo.findMany({
    where: { studentId },
    orderBy: { uploadedAt: "desc" },
    include: { analysis: { include: { faults: true } } },
  });

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>StrokeLab</CardTitle>
          <CardDescription>Video technique analysis — 2D pose-estimation metrics are decision support, not ground truth.</CardDescription>
        </div>
        <Button asChild size="sm">
          <Link href={`/stroke-lab?studentId=${studentId}`}><Upload className="size-4" />Open StrokeLab</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {videos.length === 0 && (
          <p className="text-sm text-muted-foreground">No StrokeLab videos uploaded for this athlete yet.</p>
        )}
        {videos.map((v) => (
          <Link
            key={v.id}
            href={`/stroke-lab/${v.id}`}
            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Video className="size-4" />
              </div>
              <div>
                <div className="font-medium">{v.event} — {formatDate(v.uploadedAt)}</div>
                {v.analysis && (
                  <div className="text-xs text-muted-foreground">
                    Tempo {v.analysis.strokeTempoHz?.toFixed(2)}Hz · Roll {v.analysis.bodyRollDeg?.toFixed(0)}° · Symmetry {v.analysis.recoverySymmetryPct?.toFixed(0)}%
                    {v.analysis.faults.length > 0 && ` · ${v.analysis.faults.length} fault${v.analysis.faults.length > 1 ? "s" : ""} tagged`}
                  </div>
                )}
              </div>
            </div>
            <Badge variant={STATUS_VARIANT[v.processingStatus]}>{v.processingStatus}</Badge>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
