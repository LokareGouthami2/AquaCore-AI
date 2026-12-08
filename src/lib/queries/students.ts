/**
 * Shared read-side query helpers. Every number surfaced in the UI should
 * ultimately route through here (or a route/page that queries Prisma
 * directly) rather than being hardcoded — see the project's non-functional
 * requirement that every chart/stat trace back to real rows.
 */
import { prisma } from "@/lib/prisma";
import { AlertSeverity, ResolvedStatus, type Student } from "@prisma/client";

/** Best-ever (lowest) timing per event for a student, computed on read — never stored redundantly. */
export async function getPersonalBests(studentId: string) {
  const timings = await prisma.eventTiming.findMany({
    where: { studentId },
    orderBy: { timingSeconds: "asc" },
  });
  const bestByEvent = new Map<string, (typeof timings)[number]>();
  for (const t of timings) {
    if (!bestByEvent.has(t.event)) bestByEvent.set(t.event, t);
  }
  return Array.from(bestByEvent.values());
}

/** Is this specific EventTiming row the personal best for its event? (used to badge PBs in tables/charts) */
export async function isPersonalBest(studentId: string, event: string, timingSeconds: number, excludeId?: string) {
  const better = await prisma.eventTiming.findFirst({
    where: {
      studentId,
      event,
      timingSeconds: { lt: timingSeconds },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  return !better;
}

/**
 * A student's overall status pill is driven by their highest-severity open
 * alert. No open alerts => GOOD. This keeps the roster/dashboard status
 * column fully derived from Alert rows (which are themselves derived from
 * real PhysicalRecord/Correction/EventTiming data — see lib/alerts).
 */
export async function getStudentStatus(studentId: string): Promise<AlertSeverity> {
  const alerts = await prisma.alert.findMany({
    where: { studentId, resolvedStatus: ResolvedStatus.OPEN },
    select: { severity: true },
  });
  if (alerts.some((a) => a.severity === AlertSeverity.ALERT)) return AlertSeverity.ALERT;
  if (alerts.some((a) => a.severity === AlertSeverity.NEEDS_ATTENTION)) return AlertSeverity.NEEDS_ATTENTION;
  return AlertSeverity.GOOD;
}

export interface RosterRow {
  student: Student;
  status: AlertSeverity;
  latestEvent: string | null;
  latestTiming: number | null;
  latestTimingDate: Date | null;
  timingChangePct: number | null; // vs previous timing for the same event
  latestPhysicalLoad: number | null;
  latestMentalLoad: number | null;
  latestSleepHours: number | null;
}

/** Powers the dashboard's "recent student activity" table and the roster/analytics pages. */
export async function getRosterWithStatus(options?: { batch?: string; activeOnly?: boolean }): Promise<RosterRow[]> {
  const students = await prisma.student.findMany({
    where: {
      ...(options?.activeOnly !== false ? { active: true } : {}),
      ...(options?.batch ? { batch: options.batch } : {}),
    },
    orderBy: { name: "asc" },
  });

  const rows: RosterRow[] = [];
  for (const student of students) {
    const [status, timings, physical] = await Promise.all([
      getStudentStatus(student.id),
      prisma.eventTiming.findMany({
        where: { studentId: student.id },
        orderBy: { date: "desc" },
        take: 1,
      }),
      prisma.physicalRecord.findMany({
        where: { studentId: student.id },
        orderBy: { date: "desc" },
        take: 1,
      }),
    ]);

    let timingChangePct: number | null = null;
    const latest = timings[0];
    if (latest) {
      const prior = await prisma.eventTiming.findFirst({
        where: { studentId: student.id, event: latest.event, date: { lt: latest.date } },
        orderBy: { date: "desc" },
      });
      if (prior) {
        timingChangePct = ((prior.timingSeconds - latest.timingSeconds) / prior.timingSeconds) * 100;
      }
    }

    rows.push({
      student,
      status,
      latestEvent: latest?.event ?? null,
      latestTiming: latest?.timingSeconds ?? null,
      latestTimingDate: latest?.date ?? null,
      timingChangePct,
      latestPhysicalLoad: physical[0]?.physicalLoad ?? null,
      latestMentalLoad: physical[0]?.mentalLoad ?? null,
      latestSleepHours: physical[0]?.sleepHours ?? null,
    });
  }
  return rows;
}

/** Resolve which student ids a PARENT session is linked to. */
export async function getLinkedStudentIds(parentUserId: string): Promise<string[]> {
  const links = await prisma.parentStudentLink.findMany({
    where: { parentId: parentUserId },
    select: { studentId: true },
  });
  return links.map((l) => l.studentId);
}
