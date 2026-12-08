import { prisma } from "@/lib/prisma";
import { getPersonalBests } from "@/lib/queries/students";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatDate, formatSeconds } from "@/lib/utils";
import { EventTrendCard } from "./event-trend-card";
import { AccessCard } from "./access-card";

export async function OverviewTab({ studentId }: { studentId: string }) {
  const [personalBests, latestPhysical, goals, student, allTimings, parentLinks] = await Promise.all([
    getPersonalBests(studentId),
    prisma.physicalRecord.findFirst({ where: { studentId }, orderBy: { date: "desc" } }),
    prisma.goal.findMany({ where: { studentId, status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.student.findUniqueOrThrow({
      where: { id: studentId },
      select: { name: true, mainEvents: true, user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.eventTiming.findMany({ where: { studentId }, orderBy: { date: "asc" } }),
    prisma.parentStudentLink.findMany({ where: { studentId }, include: { parent: { select: { id: true, name: true, email: true } } } }),
  ]);

  const eventsForChart = student.mainEvents.length ? student.mainEvents : personalBests.map((p) => p.event);
  const seriesByEvent: Record<string, { date: string; value: number }[]> = {};
  for (const ev of eventsForChart) {
    seriesByEvent[ev] = allTimings
      .filter((t) => t.event === ev)
      .map((t) => ({ date: formatDate(t.date), value: t.timingSeconds }));
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Performance Trend</CardTitle>
          <CardDescription>Timing history for a selected event, computed from all recorded EventTiming rows.</CardDescription>
        </CardHeader>
        <CardContent>
          <EventTrendCard seriesByEvent={seriesByEvent} />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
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

        <Card>
          <CardHeader><CardTitle>Latest Snapshot</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            {latestPhysical ? (
              <>
                <Stat label="Height" value={latestPhysical.height ? `${latestPhysical.height} cm` : "—"} />
                <Stat label="Weight" value={latestPhysical.weight ? `${latestPhysical.weight} kg` : "—"} />
                <Stat label="Physical Load" value={latestPhysical.physicalLoad?.toFixed(1) ?? "—"} />
                <Stat label="Mental Load" value={latestPhysical.mentalLoad?.toFixed(1) ?? "—"} />
                <Stat label="Sleep" value={latestPhysical.sleepHours ? `${latestPhysical.sleepHours}h` : "—"} />
                <Stat label="Recorded" value={formatDate(latestPhysical.date)} />
              </>
            ) : (
              <p className="col-span-2 text-muted-foreground">No physical records yet.</p>
            )}
          </CardContent>
        </Card>

        <AccessCard
          studentId={studentId}
          studentName={student.name}
          studentUser={student.user}
          parentUsers={parentLinks.map((l) => l.parent)}
        />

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
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
