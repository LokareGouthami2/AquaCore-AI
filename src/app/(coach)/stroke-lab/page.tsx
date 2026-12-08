import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { UploadVideoDialog } from "./upload-video-dialog";
import { Video } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<string, "outline" | "warn" | "good" | "alert"> = {
  PENDING: "outline",
  PROCESSING: "warn",
  DONE: "good",
  FAILED: "alert",
};

export default async function StrokeLabPage(props: { searchParams: Promise<{ studentId?: string }> }) {
  const searchParams = await props.searchParams;

  const [videos, students] = await Promise.all([
    prisma.strokeLabVideo.findMany({
      where: searchParams.studentId ? { studentId: searchParams.studentId } : undefined,
      orderBy: { uploadedAt: "desc" },
      include: { student: { select: { id: true, name: true, studentCode: true } }, analysis: true },
      take: 40,
    }),
    prisma.student.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">StrokeLab</h2>
          <p className="text-sm text-muted-foreground">
            Video technique analysis via MediaPipe Pose. 2D single-camera estimates — decision support for the coach, not ground truth.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/stroke-lab/compare" className="text-sm font-medium text-primary hover:underline self-center">Before/After compare</Link>
          <UploadVideoDialog students={students} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {videos.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">No StrokeLab videos yet. Upload one to get started.</CardContent>
          </Card>
        )}
        {videos.map((v) => (
          <Link key={v.id} href={`/stroke-lab/${v.id}`}>
            <Card className="h-full transition-colors hover:bg-muted/40">
              <CardHeader className="flex-row items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><Video className="size-4" />{v.event}</CardTitle>
                  <CardDescription>{v.student.name} · {v.student.studentCode}</CardDescription>
                </div>
                <Badge variant={STATUS_VARIANT[v.processingStatus]}>{v.processingStatus}</Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>Uploaded {formatDate(v.uploadedAt)}</span>
                {v.analysis && (
                  <span>
                    Tempo {v.analysis.strokeTempoHz?.toFixed(2) ?? "—"}Hz · Roll {v.analysis.bodyRollDeg?.toFixed(0) ?? "—"}° · Symmetry {v.analysis.recoverySymmetryPct?.toFixed(0) ?? "—"}%
                  </span>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
