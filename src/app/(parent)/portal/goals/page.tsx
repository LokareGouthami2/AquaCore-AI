import { requireParentSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ParentGoalsPage() {
  const { linkedStudentIds } = await requireParentSession();
  const students = await prisma.student.findMany({
    where: { id: { in: linkedStudentIds } },
    include: { goals: { orderBy: { createdAt: "desc" } } },
  });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Goals</h2>
      {students.map((s) => (
        <Card key={s.id}>
          <CardHeader><CardTitle>{s.name}</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            {s.goals.length === 0 && <p className="text-sm text-muted-foreground">No goals set yet.</p>}
            {s.goals.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                <div>
                  <div className="font-medium">{g.description}</div>
                  {g.targetDate && <div className="text-xs text-muted-foreground">Target: {formatDate(g.targetDate)}</div>}
                </div>
                <Badge variant={g.status === "ACHIEVED" ? "good" : g.status === "ACTIVE" ? "outline" : "secondary"}>{g.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
