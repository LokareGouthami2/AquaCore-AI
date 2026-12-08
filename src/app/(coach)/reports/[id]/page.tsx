import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MonthlyReportContent } from "@/lib/ai/report-generation";
import { saveReportDraftAction, approveReportAction, generateReportAction } from "../actions";

const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SECTIONS: { key: keyof MonthlyReportContent; label: string }[] = [
  { key: "summary", label: "Summary" },
  { key: "performance", label: "Performance" },
  { key: "lifestyle", label: "Lifestyle" },
  { key: "coachNotes", label: "Coach Notes" },
  { key: "corrections", label: "Corrections" },
  { key: "competitions", label: "Competitions" },
];

export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await prisma.monthlyReport.findUnique({ where: { id }, include: { student: { select: { id: true, name: true, studentCode: true } } } });
  if (!report) notFound();

  const generated = report.generatedContentJSON as unknown as MonthlyReportContent;
  const current = (report.coachEditedContentJSON as unknown as MonthlyReportContent) ?? generated;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/students/${report.student.id}`} className="text-sm text-primary hover:underline">← {report.student.name}</Link>
          <h2 className="text-lg font-semibold text-foreground">{MONTH_NAMES[report.month]} {report.year} Report</h2>
        </div>
        <Badge variant={report.status === "APPROVED" ? "good" : "secondary"}>{report.status}</Badge>
      </div>

      <form action={saveReportDraftAction.bind(null, report.id)} className="flex flex-col gap-4">
        {SECTIONS.map((s) => (
          <Card key={s.key}>
            <CardHeader><CardTitle>{s.label}</CardTitle></CardHeader>
            <CardContent>
              <textarea
                name={s.key}
                defaultValue={current[s.key]}
                rows={3}
                disabled={report.status === "APPROVED"}
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm disabled:opacity-60"
              />
            </CardContent>
          </Card>
        ))}

        {report.status !== "APPROVED" && (
          <div className="flex gap-2">
            <Button type="submit" variant="outline">Save draft</Button>
            <Button type="submit" formAction={approveReportAction.bind(null, report.id)} variant="navy">Approve & publish</Button>
          </div>
        )}
      </form>

      {report.status !== "APPROVED" && (
        <form action={generateReportAction}>
          <input type="hidden" name="studentId" value={report.student.id} />
          <input type="hidden" name="month" value={report.month} />
          <input type="hidden" name="year" value={report.year} />
          <Button type="submit" variant="ghost" size="sm" className="w-fit text-muted-foreground">Regenerate draft from latest data</Button>
        </form>
      )}
    </div>
  );
}
