import { prisma } from "@/lib/prisma";
import { AlertSeverity, ResolvedStatus } from "@prisma/client";
import { getRosterWithStatus } from "@/lib/queries/students";

export async function getDashboardStats() {
  const roster = await getRosterWithStatus({ activeOnly: true });

  const totalStudents = roster.length;
  const improving = roster.filter((r) => (r.timingChangePct ?? 0) > 0.5).length;
  const declining = roster.filter((r) => (r.timingChangePct ?? 0) < -0.5).length;
  const stable = totalStudents - improving - declining;
  const needsAttention = roster.filter((r) => r.status === AlertSeverity.NEEDS_ATTENTION).length;
  const alertCount = roster.filter((r) => r.status === AlertSeverity.ALERT).length;

  return {
    totalStudents,
    activeStudents: totalStudents,
    improving,
    declining,
    stable,
    needsAttention,
    alertCount,
    roster,
  };
}

/** Aggregate roster-wide PB-improved/declining/stable trend, bucketed by month, for the dashboard chart. */
export async function getPerformanceOverviewSeries(monthsBack = 6) {
  const since = new Date();
  since.setMonth(since.getMonth() - monthsBack);

  const timings = await prisma.eventTiming.findMany({
    where: { date: { gte: since } },
    select: { studentId: true, event: true, timingSeconds: true, date: true },
    orderBy: { date: "asc" },
  });

  // bucket by year-month
  const buckets = new Map<string, { improved: number; declined: number; stable: number }>();
  const lastSeen = new Map<string, number>(); // key: studentId::event -> last timing seen this pass

  for (const t of timings) {
    const key = `${t.studentId}::${t.event}`;
    const monthKey = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, "0")}`;
    if (!buckets.has(monthKey)) buckets.set(monthKey, { improved: 0, declined: 0, stable: 0 });

    const prior = lastSeen.get(key);
    if (prior != null) {
      const bucket = buckets.get(monthKey)!;
      const pctChange = ((prior - t.timingSeconds) / prior) * 100;
      if (pctChange > 0.3) bucket.improved += 1;
      else if (pctChange < -0.3) bucket.declined += 1;
      else bucket.stable += 1;
    }
    lastSeen.set(key, t.timingSeconds);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([month, v]) => ({ month, ...v }));
}

export async function getTopAlerts(limit = 6) {
  return prisma.alert.findMany({
    where: { resolvedStatus: ResolvedStatus.OPEN },
    include: { student: { select: { id: true, name: true, studentCode: true, batch: true } } },
    orderBy: [{ severity: "desc" }, { generatedAt: "desc" }],
    take: limit,
  });
}

export async function getRecentImportSummary() {
  return prisma.excelImportBatch.findFirst({
    orderBy: { uploadedAt: "desc" },
    include: { uploadedBy: { select: { name: true } } },
  });
}
