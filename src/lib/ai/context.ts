import { prisma } from "@/lib/prisma";
import { ResolvedStatus } from "@prisma/client";

/**
 * Assembles the structured JSON context the AI Coach Assistant reasons
 * over for a single athlete. Every field here is a real DB row — nothing
 * hardcoded — so every claim the model makes can be traced back to
 * `sourceDataRefs` style IDs if needed.
 */
export async function assembleAthleteContext(studentId: string) {
  const since90 = new Date();
  since90.setDate(since90.getDate() - 90);

  const [student, timings, physical, observations, corrections, strokeLabAnalyses, competitionResults, goals] =
    await Promise.all([
      prisma.student.findUnique({ where: { id: studentId } }),
      prisma.eventTiming.findMany({ where: { studentId, date: { gte: since90 } }, orderBy: { date: "asc" } }),
      prisma.physicalRecord.findMany({ where: { studentId, date: { gte: since90 } }, orderBy: { date: "asc" } }),
      prisma.coachObservation.findMany({ where: { studentId, date: { gte: since90 } }, orderBy: { date: "asc" } }),
      prisma.correction.findMany({ where: { studentId }, orderBy: { date: "desc" }, take: 20 }),
      prisma.strokeLabAnalysis.findMany({
        where: { video: { studentId } },
        include: { faults: true, video: { select: { event: true, uploadedAt: true } } },
        orderBy: { generatedAt: "desc" },
        take: 10,
      }),
      prisma.competitionResult.findMany({
        where: { studentId },
        include: { competition: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.goal.findMany({ where: { studentId }, orderBy: { createdAt: "desc" } }),
    ]);

  if (!student) return null;

  return {
    student: {
      id: student.id,
      name: student.name,
      studentCode: student.studentCode,
      batch: student.batch,
      swimmingLevel: student.swimmingLevel,
      mainStrokes: student.mainStrokes,
      mainEvents: student.mainEvents,
    },
    // last 90 days of raw history — dates included so the model can cite them
    eventTimings: timings.map((t) => ({ id: t.id, event: t.event, timingSeconds: t.timingSeconds, date: t.date.toISOString().slice(0, 10), source: t.source })),
    physicalRecords: physical.map((p) => ({ id: p.id, date: p.date.toISOString().slice(0, 10), physicalLoad: p.physicalLoad, mentalLoad: p.mentalLoad, sleepHours: p.sleepHours, weight: p.weight, source: p.source })),
    attendanceAndObservations: observations.map((o) => ({ id: o.id, date: o.date.toISOString().slice(0, 10), effortRating: o.effortRating, disciplineRating: o.disciplineRating, focusRating: o.focusRating, attendance: o.attendance, note: o.note, technicalProblem: o.technicalProblem })),
    corrections: corrections.map((c) => ({ id: c.id, date: c.date.toISOString().slice(0, 10), description: c.description, status: c.status })),
    strokeLabAnalyses: strokeLabAnalyses.map((a) => ({
      id: a.id,
      event: a.video.event,
      date: a.video.uploadedAt.toISOString().slice(0, 10),
      strokeTempoHz: a.strokeTempoHz,
      bodyRollDeg: a.bodyRollDeg,
      breathingRatePerMin: a.breathingRatePerMin,
      recoverySymmetryPct: a.recoverySymmetryPct,
      faults: a.faults.map((f) => ({ faultType: f.faultType, severity: f.severity, note: f.note })),
    })),
    competitionResults: competitionResults.map((r) => ({ competition: r.competition.name, date: r.competition.date.toISOString().slice(0, 10), event: r.event, resultSeconds: r.resultSeconds, placement: r.placement })),
    goals: goals.map((g) => ({ description: g.description, targetEvent: g.targetEvent, targetDate: g.targetDate?.toISOString().slice(0, 10), status: g.status })),
  };
}

/** Aggregate roster-wide summary for "all athletes" scope queries — kept small to control token usage. */
export async function assembleRosterSummary() {
  const students = await prisma.student.findMany({ where: { active: true }, select: { id: true, name: true, studentCode: true, batch: true } });

  const alerts = await prisma.alert.findMany({
    where: { resolvedStatus: ResolvedStatus.OPEN },
    include: { student: { select: { name: true } } },
    orderBy: { severity: "desc" },
  });

  const openCorrections = await prisma.correction.groupBy({
    by: ["studentId"],
    where: { status: "OPEN" },
    _count: { _all: true },
  });
  const studentById = new Map(students.map((s) => [s.id, s.name]));

  return {
    rosterSize: students.length,
    batches: Array.from(new Set(students.map((s) => s.batch).filter(Boolean))),
    openAlerts: alerts.map((a) => ({ student: a.student.name, type: a.type, severity: a.severity, message: a.message })),
    studentsWithOpenCorrections: openCorrections.map((c) => ({ student: studentById.get(c.studentId), openCount: c._count._all })),
  };
}
