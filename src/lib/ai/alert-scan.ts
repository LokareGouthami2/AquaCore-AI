/**
 * Background alert-generation job. Scans recent data for every active
 * athlete and writes AIInsight/Alert rows that power the dashboard's "Top
 * Alerts" panel.
 *
 * Implementation note: this uses rule-based thresholds (deterministic,
 * auditable, cheap to run on every athlete) rather than an LLM call per
 * athlete — every alert still stores exactly which records triggered it via
 * `sourceDataRefs`, satisfying the "always auditable" requirement. An LLM
 * summarization pass could be layered on top (see `lib/ai/client.ts`) to
 * turn a batch of raw alerts into a narrative digest, but the threshold
 * logic itself stays rule-based so alerts are reproducible and don't depend
 * on model availability.
 *
 * In production this would run on a schedule (e.g. a cron-triggered route,
 * or a repeating BullMQ job via lib/queue.ts). In this environment it's
 * exposed as a manually-triggered job from the Alerts page, since no
 * external cron scheduler is available.
 */
import { prisma } from "@/lib/prisma";
import { AlertSeverity, AlertType, ResolvedStatus, CorrectionStatus } from "@prisma/client";

const HIGH_LOAD_THRESHOLD = 7.5;
const LOW_SLEEP_THRESHOLD = 6;
const RECENT_RECORDS_WINDOW = 5;
const DECLINE_PCT_THRESHOLD = -2; // % change vs prior timing for the same event

export interface AlertScanResult {
  studentsScanned: number;
  alertsCreated: number;
}

export async function runAlertScan(): Promise<AlertScanResult> {
  const students = await prisma.student.findMany({ where: { active: true } });
  let alertsCreated = 0;

  for (const student of students) {
    // avoid duplicate open alerts of the same type for the same student
    const existingOpenTypes = new Set(
      (await prisma.alert.findMany({
        where: { studentId: student.id, resolvedStatus: ResolvedStatus.OPEN },
        select: { type: true },
      })).map((a) => a.type),
    );

    const recentPhysical = await prisma.physicalRecord.findMany({
      where: { studentId: student.id },
      orderBy: { date: "desc" },
      take: RECENT_RECORDS_WINDOW,
    });

    if (recentPhysical.length > 0) {
      const avgLoad = recentPhysical.reduce((s, r) => s + (r.physicalLoad ?? 0), 0) / recentPhysical.length;
      const avgSleep = recentPhysical.reduce((s, r) => s + (r.sleepHours ?? 0), 0) / recentPhysical.length;

      if (avgLoad >= HIGH_LOAD_THRESHOLD && !existingOpenTypes.has(AlertType.HIGH_PHYSICAL_LOAD)) {
        await prisma.alert.create({
          data: {
            studentId: student.id,
            type: AlertType.HIGH_PHYSICAL_LOAD,
            severity: AlertSeverity.ALERT,
            message: `Physical load has averaged ${avgLoad.toFixed(1)}/10 over the last ${recentPhysical.length} recorded sessions — above the recommended sustained range.`,
            sourceDataRefs: { physicalRecordIds: recentPhysical.map((r) => r.id) },
            resolvedStatus: ResolvedStatus.OPEN,
          },
        });
        alertsCreated++;
      } else if (avgSleep > 0 && avgSleep <= LOW_SLEEP_THRESHOLD && !existingOpenTypes.has(AlertType.LOW_SLEEP)) {
        await prisma.alert.create({
          data: {
            studentId: student.id,
            type: AlertType.LOW_SLEEP,
            severity: AlertSeverity.NEEDS_ATTENTION,
            message: `Average sleep over the last ${recentPhysical.length} logged nights is ${avgSleep.toFixed(1)}h, below the 7-9h target range for this age group.`,
            sourceDataRefs: { physicalRecordIds: recentPhysical.map((r) => r.id) },
            resolvedStatus: ResolvedStatus.OPEN,
          },
        });
        alertsCreated++;
      }
    }

    const openCorrections = await prisma.correction.findMany({
      where: { studentId: student.id, status: CorrectionStatus.OPEN },
    });
    if (openCorrections.length >= 2 && !existingOpenTypes.has(AlertType.REPEATED_TECHNICAL_ISSUE)) {
      await prisma.alert.create({
        data: {
          studentId: student.id,
          type: AlertType.REPEATED_TECHNICAL_ISSUE,
          severity: AlertSeverity.NEEDS_ATTENTION,
          message: `${openCorrections.length} technical corrections remain unresolved.`,
          sourceDataRefs: { correctionIds: openCorrections.map((c) => c.id) },
          resolvedStatus: ResolvedStatus.OPEN,
        },
      });
      alertsCreated++;
    }

    // declining performance: compare most recent timing per event to the one before it
    if (!existingOpenTypes.has(AlertType.DECLINING_PERFORMANCE)) {
      for (const event of student.mainEvents) {
        const timings = await prisma.eventTiming.findMany({
          where: { studentId: student.id, event },
          orderBy: { date: "desc" },
          take: 2,
        });
        if (timings.length < 2) continue;
        const [latest, prior] = timings;
        const pctChange = ((prior.timingSeconds - latest.timingSeconds) / prior.timingSeconds) * 100;
        if (pctChange < DECLINE_PCT_THRESHOLD) {
          await prisma.alert.create({
            data: {
              studentId: student.id,
              type: AlertType.DECLINING_PERFORMANCE,
              severity: AlertSeverity.NEEDS_ATTENTION,
              message: `${event} timing slipped ${Math.abs(pctChange).toFixed(1)}% from the previous recorded time (${prior.timingSeconds.toFixed(2)}s → ${latest.timingSeconds.toFixed(2)}s).`,
              sourceDataRefs: { eventTimingIds: [prior.id, latest.id] },
              resolvedStatus: ResolvedStatus.OPEN,
            },
          });
          alertsCreated++;
          break;
        }
      }
    }
  }

  return { studentsScanned: students.length, alertsCreated };
}
