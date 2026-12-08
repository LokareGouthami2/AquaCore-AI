import { notFound } from "next/navigation";
import { requireParentSession } from "@/lib/session";
import { requireStudentAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getPersonalBests } from "@/lib/queries/students";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendLineChart } from "@/components/charts/trend-line-chart";
import { formatDate, formatSeconds } from "@/lib/utils";
import { ParentDailyEntryDialog } from "./daily-entry-dialog";

export const dynamic = "force-dynamic";

export default async function ChildPortalPage(props: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await props.params;
  const { user, linkedStudentIds } = await requireParentSession();
  requireStudentAccess(user, studentId, linkedStudentIds);

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) notFound();

  const [personalBests, timings, goals, latestReport, physical] = await Promise.all([
    getPersonalBests(studentId),
    prisma.eventTiming.findMany({ where: { studentId, event: student.mainEvents[0] }, orderBy: { date: "asc" } }),
    prisma.goal.findMany({ where: { studentId, status: "ACTIVE" }, orderBy: { createdAt: "desc" } }),
    prisma.monthlyReport.findFirst({ where: { studentId, status: "APPROVED" }, orderBy: [{ year: "desc" }, { month: "desc" }] }),
    prisma.physicalRecord.findMany({ where: { studentId }, orderBy: { date: "asc" }, take: 30 }),
  ]);

  const series = timings.map((t) => ({ date: formatDate(t.date), value: t.timingSeconds }));
  const sleepSeries = physical.filter((p) => p.sleepHours != null).map((p) => ({ date: formatDate(p.date), value: p.sleepHours! }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{student.name}</h2>
          <p className="text-sm text-muted-foreground">{student.batch} · {student.swimmingLevel}</p>
        </div>
        <ParentDailyEntryDialog studentId={studentId} suggestedEvents={student.mainEvents} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{student.mainEvents[0] ?? "Performance"} Trend</CardTitle>
            <CardDescription>Lower is faster — an upward line means improvement.</CardDescription>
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Sleep</CardTitle><CardDescription>Includes entries you and the coach have both logged.</CardDescription></CardHeader>
          <CardContent><TrendLineChart data={sleepSeries} unit="h" color="oklch(0.55 0.14 240)" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Active Goals</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            {goals.length === 0 && <p className="text-sm text-muted-foreground">No active goals.</p>}
            {goals.map((g) => (
              <div key={g.id} className="rounded-lg border border-border p-2.5 text-sm">
                <div className="font-medium">{g.description}</div>
                {g.targetDate && <div className="text-xs text-muted-foreground">Target: {formatDate(g.targetDate)}</div>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Latest Coach Summary</CardTitle>
          <CardDescription>Only coach-approved monthly reports are shown here.</CardDescription>
        </CardHeader>
        <CardContent>
          {latestReport ? (
            <div className="flex flex-col gap-2 text-sm">
              <Badge variant="outline" className="w-fit">{latestReport.month}/{latestReport.year}</Badge>
              <p>{(latestReport.coachEditedContentJSON as { summary?: string } | null)?.summary ?? (latestReport.generatedContentJSON as { summary?: string }).summary}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No approved report yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
