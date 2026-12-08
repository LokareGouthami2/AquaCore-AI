import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatSeconds } from "@/lib/utils";

type HistoryEntry = { date: Date; kind: string; description: string; source?: string };

export async function HistoryTab({ studentId }: { studentId: string }) {
  const [timings, physical, observations, corrections, competitionResults] = await Promise.all([
    prisma.eventTiming.findMany({ where: { studentId } }),
    prisma.physicalRecord.findMany({ where: { studentId } }),
    prisma.coachObservation.findMany({ where: { studentId } }),
    prisma.correction.findMany({ where: { studentId } }),
    prisma.competitionResult.findMany({ where: { studentId }, include: { competition: true } }),
  ]);

  const entries: HistoryEntry[] = [
    ...timings.map((t) => ({ date: t.date, kind: "Timing", description: `${t.event}: ${formatSeconds(t.timingSeconds)}`, source: t.source })),
    ...physical.map((p) => ({
      date: p.date,
      kind: "Physical",
      description: `PL ${p.physicalLoad ?? "—"} · ML ${p.mentalLoad ?? "—"} · Sleep ${p.sleepHours ?? "—"}h${p.weight ? ` · ${p.weight}kg` : ""}`,
      source: p.source,
    })),
    ...observations.map((o) => ({ date: o.date, kind: "Observation", description: o.note ?? o.technicalProblem ?? "Coach observation logged" })),
    ...corrections.map((c) => ({ date: c.date, kind: "Correction", description: `${c.description} (${c.status})` })),
    ...competitionResults.map((r) => ({
      date: r.competition.date,
      kind: "Competition",
      description: `${r.competition.name} — ${r.event}: ${formatSeconds(r.resultSeconds)}${r.placement ? ` (#${r.placement})` : ""}`,
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <Card>
      <CardHeader>
        <CardTitle>Full History</CardTitle>
        <CardDescription>Every record ever entered for this athlete, newest first. Nothing is ever overwritten — corrections and updates always add new dated rows.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {entries.length === 0 && <p className="text-sm text-muted-foreground">No history yet.</p>}
        {entries.map((e, i) => (
          <div key={i} className="flex items-start gap-3 border-b border-border py-2 text-sm last:border-0">
            <span className="w-24 shrink-0 text-xs text-muted-foreground">{formatDate(e.date)}</span>
            <Badge variant="outline" className="shrink-0">{e.kind}</Badge>
            <span className="text-foreground">{e.description}</span>
            {e.source && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{e.source.replace(/_/g, " ")}</span>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
