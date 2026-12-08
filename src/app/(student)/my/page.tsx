import { requireStudentSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getPersonalBests } from "@/lib/queries/students";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendLineChart } from "@/components/charts/trend-line-chart";
import { formatDate, formatSeconds } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MyProgressPage() {
  const user = await requireStudentSession();
  const studentId = user.studentId!;

  const student = await prisma.student.findUniqueOrThrow({ where: { id: studentId } });

  const [personalBests, timings, goal, observations, latestReport] = await Promise.all([
    getPersonalBests(studentId),
    prisma.eventTiming.findMany({ where: { studentId, event: student.mainEvents[0] }, orderBy: { date: "asc" } }),
    prisma.goal.findFirst({ where: { studentId, status: "ACTIVE" }, orderBy: { createdAt: "desc" } }),
    // read-only, coach-approved only — reusing visibleToParent as the shared "approved for family" flag
    prisma.coachObservation.findMany({ where: { studentId, visibleToParent: true, note: { not: null } }, orderBy: { date: "desc" }, take: 5 }),
    prisma.monthlyReport.findFirst({ where: { studentId, status: "APPROVED" }, orderBy: [{ year: "desc" }, { month: "desc" }] }),
  ]);

  const series = timings.map((t) => ({ date: formatDate(t.date), value: t.timingSeconds }));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold">Welcome, {student.name.split(" ")[0]}</h2>
        <p className="text-sm text-muted-foreground">Your progress, personal bests, and coach feedback — read-only.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{student.mainEvents[0] ?? "Performance"} Trend</CardTitle>
            <CardDescription>Lower is faster.</CardDescription>
          </CardHeader>
          <CardContent><TrendLineChart data={series} reverseYAxis unit="s" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Personal Bests</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            {personalBests.length === 0 && <p className="text-sm text-muted-foreground">No timings recorded yet.</p>}
            {personalBests.map((pb) => (
              <div key={pb.event} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{pb.event}</span>
                <span className="font-medium">{formatSeconds(pb.timingSeconds)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Next Goal</CardTitle></CardHeader>
          <CardContent>
            {goal ? (
              <div>
                <div className="font-medium">{goal.description}</div>
                {goal.targetDate && <div className="mt-1 text-xs text-muted-foreground">Target: {formatDate(goal.targetDate)}</div>}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No active goal set yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Coach Feedback</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            {observations.length === 0 && <p className="text-sm text-muted-foreground">No feedback shared yet.</p>}
            {observations.map((o) => (
              <div key={o.id} className="rounded-lg border border-border p-2.5 text-sm">
                <div className="text-xs text-muted-foreground">{formatDate(o.date)}</div>
                <p>{o.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {latestReport && (
        <Card>
          <CardHeader><CardTitle>Latest Monthly Report</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm">{(latestReport.coachEditedContentJSON as { summary?: string } | null)?.summary ?? (latestReport.generatedContentJSON as { summary?: string }).summary}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
