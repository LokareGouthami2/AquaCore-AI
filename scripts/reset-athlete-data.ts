/**
 * Wipes every piece of athlete/demo data — students, their full history,
 * competitions, StrokeLab videos, reports, alerts, import batches, and any
 * PARENT/STUDENT login accounts (which only exist to represent a student
 * that's about to be deleted anyway). COACH_ADMIN accounts are left alone
 * so nobody gets locked out.
 *
 * One-off maintenance script — not part of the app's normal runtime.
 * Usage: DATABASE_URL=... DIRECT_URL=... npx tsx scripts/reset-athlete-data.ts
 */
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const counts = {
    auditLog: (await prisma.auditLog.deleteMany()).count,
    monthlyReport: (await prisma.monthlyReport.deleteMany()).count,
    alert: (await prisma.alert.deleteMany()).count,
    aiInsight: (await prisma.aIInsight.deleteMany()).count,
    strokeLabFault: (await prisma.strokeLabFault.deleteMany()).count,
    strokeLabAnalysis: (await prisma.strokeLabAnalysis.deleteMany()).count,
    strokeLabVideo: (await prisma.strokeLabVideo.deleteMany()).count,
    competitionResult: (await prisma.competitionResult.deleteMany()).count,
    competition: (await prisma.competition.deleteMany()).count,
    goal: (await prisma.goal.deleteMany()).count,
    correction: (await prisma.correction.deleteMany()).count,
    coachObservation: (await prisma.coachObservation.deleteMany()).count,
    physicalRecord: (await prisma.physicalRecord.deleteMany()).count,
    eventTiming: (await prisma.eventTiming.deleteMany()).count,
    excelImportBatch: (await prisma.excelImportBatch.deleteMany()).count,
    parentStudentLink: (await prisma.parentStudentLink.deleteMany()).count,
    student: (await prisma.student.deleteMany()).count,
    nonCoachUser: (await prisma.user.deleteMany({ where: { role: { not: Role.COACH_ADMIN } } })).count,
  };

  const remainingCoaches = await prisma.user.findMany({ where: { role: Role.COACH_ADMIN }, select: { email: true } });

  console.log("Deleted:", counts);
  console.log("Coach accounts kept (still able to log in):", remainingCoaches.map((c) => c.email));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
