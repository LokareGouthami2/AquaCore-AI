import { requireParentSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default async function ParentReportsPage() {
  const { linkedStudentIds } = await requireParentSession();
  const students = await prisma.student.findMany({
    where: { id: { in: linkedStudentIds } },
    include: { monthlyReports: { where: { status: "APPROVED" }, orderBy: [{ year: "desc" }, { month: "desc" }] } },
  });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Monthly Reports</h2>
      {students.map((s) => (
        <div key={s.id} className="flex flex-col gap-3">
          <h3 className="text-sm font-medium text-muted-foreground">{s.name}</h3>
          {s.monthlyReports.length === 0 && <p className="text-sm text-muted-foreground">No approved reports yet.</p>}
          {s.monthlyReports.map((r) => {
            const content = (r.coachEditedContentJSON ?? r.generatedContentJSON) as Record<string, string>;
            return (
              <Card key={r.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle>{MONTH_NAMES[r.month]} {r.year}</CardTitle>
                  <Badge variant="good">Approved</Badge>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-sm">
                  {Object.entries(content).map(([key, value]) => (
                    <div key={key}>
                      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{key}</div>
                      <p>{value || "—"}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ))}
    </div>
  );
}
