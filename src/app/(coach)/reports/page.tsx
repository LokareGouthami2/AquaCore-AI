import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { generateReportAction } from "./actions";

const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default async function ReportsPage() {
  const now = new Date();
  const [students, reports] = await Promise.all([
    prisma.student.findMany({ where: { active: true }, select: { id: true, name: true, studentCode: true }, orderBy: { name: "asc" } }),
    prisma.monthlyReport.findMany({
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 30,
      include: { student: { select: { id: true, name: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Monthly Reports</h2>
        <p className="text-sm text-muted-foreground">Draft a report from that month&rsquo;s stored data, edit any section, then approve to publish to the parent/student view.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Generate a Report</CardTitle></CardHeader>
        <CardContent>
          <form action={generateReportAction} className="flex flex-wrap items-end gap-2">
            <select name="studentId" required className="h-9 rounded-lg border border-input bg-card px-3 text-sm">
              <option value="">Select student…</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentCode})</option>)}
            </select>
            <select name="month" defaultValue={now.getMonth() + 1} className="h-9 rounded-lg border border-input bg-card px-3 text-sm">
              {MONTH_NAMES.slice(1).map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select name="year" defaultValue={now.getFullYear()} className="h-9 rounded-lg border border-input bg-card px-3 text-sm">
              {[now.getFullYear(), now.getFullYear() - 1].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <Button type="submit" variant="navy">Generate draft</Button>
          </form>
          {!process.env.ANTHROPIC_API_KEY && (
            <p className="mt-2 text-xs text-muted-foreground">ANTHROPIC_API_KEY is not set — reports will use a data-templated draft instead of AI-authored prose until it&rsquo;s configured.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {reports.map((r) => (
          <Link key={r.id} href={`/reports/${r.id}`}>
            <Card className="transition-shadow hover:shadow-md">
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{r.student.name}</p>
                  <p className="text-xs text-muted-foreground">{MONTH_NAMES[r.month]} {r.year}</p>
                </div>
                <Badge variant={r.status === "APPROVED" ? "good" : "secondary"}>{r.status}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
        {reports.length === 0 && <p className="text-sm text-muted-foreground">No reports generated yet.</p>}
      </div>
    </div>
  );
}
