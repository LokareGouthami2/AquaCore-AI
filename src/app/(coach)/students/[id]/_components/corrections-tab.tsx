import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { AddCorrectionDialog } from "./add-correction-dialog";
import { ResolveCorrectionButton } from "./resolve-correction-button";

export async function CorrectionsTab({ studentId }: { studentId: string }) {
  const corrections = await prisma.correction.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
    include: { relatedStrokeLabAnalysis: { include: { video: true } } },
  });

  const open = corrections.filter((c) => c.status === "OPEN");
  const resolved = corrections.filter((c) => c.status === "RESOLVED");

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Technical Corrections</CardTitle>
          <CardDescription>{open.length} open · {resolved.length} resolved</CardDescription>
        </div>
        <AddCorrectionDialog studentId={studentId} />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {corrections.length === 0 && <p className="text-sm text-muted-foreground">No corrections logged yet.</p>}
        {corrections.map((c) => (
          <div key={c.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium">{formatDate(c.date)}</span>
                <Badge variant={c.status === "OPEN" ? "warn" : "good"}>{c.status}</Badge>
                {c.relatedStrokeLabAnalysis && <Badge variant="outline">Linked to StrokeLab</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{c.description}</p>
            </div>
            {c.status === "OPEN" && <ResolveCorrectionButton studentId={studentId} correctionId={c.id} />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
