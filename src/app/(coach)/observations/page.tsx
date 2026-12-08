import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function ObservationsPage() {
  const observations = await prisma.coachObservation.findMany({
    orderBy: { date: "desc" },
    take: 100,
    include: { student: { select: { id: true, name: true, studentCode: true } }, author: { select: { name: true } } },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Observations</h2>
        <p className="text-sm text-muted-foreground">Coach-logged effort, discipline, focus, attendance and notes across the roster.</p>
      </div>
      <Card>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                <th className="px-5 py-2">Date</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">E/D/F</th><th className="px-3 py-2">Attendance</th><th className="px-3 py-2">Note</th><th className="px-3 py-2">Technical</th>
              </tr>
            </thead>
            <tbody>
              {observations.map((o) => (
                <tr key={o.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                  <td className="px-5 py-2.5 text-muted-foreground">{formatDate(o.date)}</td>
                  <td className="px-3 py-2.5">
                    <Link href={`/students/${o.student.id}`} className="font-medium text-foreground hover:underline">{o.student.name}</Link>
                  </td>
                  <td className="px-3 py-2.5">{o.effortRating ?? "—"}/{o.disciplineRating ?? "—"}/{o.focusRating ?? "—"}</td>
                  <td className="px-3 py-2.5"><Badge variant={o.attendance ? "good" : "alert"}>{o.attendance ? "Present" : "Absent"}</Badge></td>
                  <td className="px-3 py-2.5 max-w-xs truncate text-muted-foreground">{o.note ?? "—"}</td>
                  <td className="px-3 py-2.5 text-[oklch(0.5_0.2_25)]">{o.technicalProblem ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
