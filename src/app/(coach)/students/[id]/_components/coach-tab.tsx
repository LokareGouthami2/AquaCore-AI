import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { AddObservationDialog } from "./add-observation-dialog";
import { AddGoalDialog } from "./add-goal-dialog";

export async function CoachTab({ studentId }: { studentId: string }) {
  const [observations, goals] = await Promise.all([
    prisma.coachObservation.findMany({ where: { studentId }, orderBy: { date: "desc" }, take: 20 }),
    prisma.goal.findMany({ where: { studentId }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Coach Observations</CardTitle>
            <CardDescription>Effort, discipline, focus ratings and free-text notes.</CardDescription>
          </div>
          <AddObservationDialog studentId={studentId} />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {observations.length === 0 && <p className="text-sm text-muted-foreground">No observations recorded yet.</p>}
          {observations.map((o) => (
            <div key={o.id} className="rounded-lg border border-border p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">{formatDate(o.date)}</span>
                <div className="flex gap-1.5 text-xs">
                  {o.effortRating != null && <Badge variant="outline">Effort {o.effortRating}/5</Badge>}
                  {o.disciplineRating != null && <Badge variant="outline">Discipline {o.disciplineRating}/5</Badge>}
                  {o.focusRating != null && <Badge variant="outline">Focus {o.focusRating}/5</Badge>}
                </div>
              </div>
              {o.note && <p className="mt-1.5 text-muted-foreground">{o.note}</p>}
              {o.technicalProblem && <p className="mt-1 text-xs text-amber-700">Technical: {o.technicalProblem}</p>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Goals</CardTitle>
          <AddGoalDialog studentId={studentId} />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {goals.length === 0 && <p className="text-sm text-muted-foreground">No goals set.</p>}
          {goals.map((g) => (
            <div key={g.id} className="rounded-lg border border-border p-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{g.description}</span>
                <Badge variant={g.status === "ACHIEVED" ? "good" : g.status === "ACTIVE" ? "outline" : "secondary"}>{g.status}</Badge>
              </div>
              {g.targetDate && <div className="mt-1 text-xs text-muted-foreground">Target: {formatDate(g.targetDate)}</div>}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
