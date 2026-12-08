"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { generateMonthlyReportContent, type MonthlyReportContent } from "@/lib/ai/report-generation";
import { ReportStatus, Prisma } from "@prisma/client";

export async function generateReportAction(formData: FormData) {
  const user = await requireCoachSession();
  const studentId = String(formData.get("studentId") ?? "");
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));
  if (!studentId || !month || !year) throw new Error("studentId, month, and year are required");

  const existing = await prisma.monthlyReport.findUnique({ where: { studentId_month_year: { studentId, month, year } } });
  const content = await generateMonthlyReportContent(studentId, month, year);

  const contentJson = content as unknown as Prisma.InputJsonValue;
  const report = existing
    ? await prisma.monthlyReport.update({ where: { id: existing.id }, data: { generatedContentJSON: contentJson } })
    : await prisma.monthlyReport.create({ data: { studentId, month, year, generatedContentJSON: contentJson, status: ReportStatus.DRAFT } });

  await logAudit({ userId: user.id, action: existing ? "REGENERATE" : "CREATE", entityType: "MonthlyReport", entityId: report.id });
  redirect(`/reports/${report.id}`);
}

export async function saveReportDraftAction(reportId: string, formData: FormData) {
  const user = await requireCoachSession();

  const content: MonthlyReportContent = {
    summary: String(formData.get("summary") ?? ""),
    performance: String(formData.get("performance") ?? ""),
    lifestyle: String(formData.get("lifestyle") ?? ""),
    coachNotes: String(formData.get("coachNotes") ?? ""),
    corrections: String(formData.get("corrections") ?? ""),
    competitions: String(formData.get("competitions") ?? ""),
  };

  await prisma.monthlyReport.update({ where: { id: reportId }, data: { coachEditedContentJSON: content as unknown as Prisma.InputJsonValue } });
  await logAudit({ userId: user.id, action: "UPDATE", entityType: "MonthlyReport", entityId: reportId });
  revalidatePath(`/reports/${reportId}`);
}

export async function approveReportAction(reportId: string) {
  const user = await requireCoachSession();
  await prisma.monthlyReport.update({
    where: { id: reportId },
    data: { status: ReportStatus.APPROVED, approvedByUserId: user.id, approvedAt: new Date() },
  });
  await logAudit({ userId: user.id, action: "APPROVE", entityType: "MonthlyReport", entityId: reportId });
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/reports");
}
