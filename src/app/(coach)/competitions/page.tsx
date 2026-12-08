import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate, formatSeconds } from "@/lib/utils";
import { createCompetitionAction, addCompetitionResultAction } from "./actions";

export default async function CompetitionsPage() {
  const [competitions, students] = await Promise.all([
    prisma.competition.findMany({
      orderBy: { date: "desc" },
      include: { results: { include: { student: { select: { name: true, studentCode: true } } } } },
    }),
    prisma.student.findMany({ where: { active: true }, select: { id: true, name: true, studentCode: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Competitions</h2>
        <p className="text-sm text-muted-foreground">Manage meets and log results — visible to parents/students once entered.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>New Competition</CardTitle></CardHeader>
        <CardContent>
          <form action={createCompetitionAction} className="flex flex-wrap gap-2">
            <input name="name" placeholder="Competition name" required className="h-9 flex-1 min-w-48 rounded-lg border border-input bg-card px-3 text-sm" />
            <input name="date" type="date" required className="h-9 rounded-lg border border-input bg-card px-3 text-sm" />
            <input name="location" placeholder="Location" className="h-9 rounded-lg border border-input bg-card px-3 text-sm" />
            <Button type="submit" variant="navy">Create</Button>
          </form>
        </CardContent>
      </Card>

      {competitions.map((c) => (
        <Card key={c.id}>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>{c.name}</CardTitle>
              <p className="text-xs text-muted-foreground">{formatDate(c.date)} · {c.location ?? "—"}</p>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                  <th className="py-2 pr-3">Student</th><th className="py-2 pr-3">Event</th><th className="py-2 pr-3">Result</th><th className="py-2 pr-3">Placement</th><th className="py-2 pr-3">Observation</th>
                </tr>
              </thead>
              <tbody>
                {c.results.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-3 font-medium text-foreground">{r.student.name}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{r.event}</td>
                    <td className="py-2 pr-3">{formatSeconds(r.resultSeconds)}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{r.placement ?? "—"}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{r.raceObservation ?? "—"}</td>
                  </tr>
                ))}
                {c.results.length === 0 && <tr><td colSpan={5} className="py-3 text-center text-muted-foreground">No results logged yet.</td></tr>}
              </tbody>
            </table>
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-primary">+ Add result</summary>
              <form action={addCompetitionResultAction} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="competitionId" value={c.id} />
                <select name="studentId" required className="h-9 rounded-lg border border-input bg-card px-3 text-sm">
                  <option value="">Student…</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentCode})</option>)}
                </select>
                <input name="event" placeholder="Event" required className="h-9 rounded-lg border border-input bg-card px-3 text-sm" />
                <input name="resultSeconds" type="number" step="0.01" placeholder="Result (sec)" className="h-9 w-32 rounded-lg border border-input bg-card px-3 text-sm" />
                <input name="placement" type="number" placeholder="Placement" className="h-9 w-28 rounded-lg border border-input bg-card px-3 text-sm" />
                <input name="raceObservation" placeholder="Race observation" className="h-9 flex-1 min-w-48 rounded-lg border border-input bg-card px-3 text-sm" />
                <input name="qualificationTarget" placeholder="Qualification target" className="h-9 rounded-lg border border-input bg-card px-3 text-sm" />
                <Button type="submit" variant="outline">Add result</Button>
              </form>
            </details>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
