/**
 * Query helpers powering the Athlete Profile page (Overview / Performance /
 * Lifestyle / Coach / Corrections / StrokeLab / History tabs). Everything
 * here reads directly from Prisma — nothing is cached/hardcoded.
 */
import { prisma } from "@/lib/prisma";
import { getPersonalBests } from "@/lib/queries/students";

export async function getStudentOrThrow(studentId: string) {
  return prisma.student.findUniqueOrThrow({ where: { id: studentId } });
}

export async function getEventTimingSeries(studentId: string, event: string) {
  return prisma.eventTiming.findMany({
    where: { studentId, event },
    orderBy: { date: "asc" },
  });
}

export async function getDistinctEvents(studentId: string): Promise<string[]> {
  const rows = await prisma.eventTiming.findMany({
    where: { studentId },
    select: { event: true },
    distinct: ["event"],
  });
  return rows.map((r) => r.event);
}

export async function getLatestPhysicalSnapshot(studentId: string) {
  return prisma.physicalRecord.findFirst({
    where: { studentId },
    orderBy: { date: "desc" },
  });
}

export async function getPhysicalHistory(studentId: string, limit = 60) {
  return prisma.physicalRecord.findMany({
    where: { studentId },
    orderBy: { date: "asc" },
    take: limit,
  });
}

export async function getCoachObservations(studentId: string, limit = 20) {
  return prisma.coachObservation.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
    take: limit,
    include: { author: { select: { name: true } } },
  });
}

export async function getGoals(studentId: string) {
  return prisma.goal.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCorrections(studentId: string) {
  return prisma.correction.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
    include: {
      faults: true,
      relatedStrokeLabAnalysis: { include: { video: { select: { event: true } } } },
      author: { select: { name: true } },
    },
  });
}

export async function getStrokeLabVideos(studentId: string) {
  return prisma.strokeLabVideo.findMany({
    where: { studentId },
    orderBy: { uploadedAt: "desc" },
    include: { analysis: { include: { faults: true } } },
  });
}

export async function getCompetitionResultsForStudent(studentId: string) {
  return prisma.competitionResult.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    include: { competition: true },
  });
}

/**
 * Full audit-style history feed for the History tab: every EventTiming,
 * PhysicalRecord, and CoachObservation row for this student, merged and
 * sorted, each tagged with its source so parent vs coach entries stay
 * visually distinct and never silently blended.
 */
export async function getFullHistoryFeed(studentId: string) {
  const [timings, physicals, observations] = await Promise.all([
    prisma.eventTiming.findMany({ where: { studentId }, orderBy: { date: "desc" } }),
    prisma.physicalRecord.findMany({ where: { studentId }, orderBy: { date: "desc" } }),
    prisma.coachObservation.findMany({ where: { studentId }, orderBy: { date: "desc" } }),
  ]);

  type FeedItem =
    | { kind: "timing"; date: Date; data: (typeof timings)[number] }
    | { kind: "physical"; date: Date; data: (typeof physicals)[number] }
    | { kind: "observation"; date: Date; data: (typeof observations)[number] };

  const feed: FeedItem[] = [
    ...timings.map((t) => ({ kind: "timing" as const, date: t.date, data: t })),
    ...physicals.map((p) => ({ kind: "physical" as const, date: p.date, data: p })),
    ...observations.map((o) => ({ kind: "observation" as const, date: o.date, data: o })),
  ];
  feed.sort((a, b) => b.date.getTime() - a.date.getTime());
  return feed;
}

export async function getProfileOverviewData(studentId: string) {
  const [student, personalBests, latestPhysical, events] = await Promise.all([
    getStudentOrThrow(studentId),
    getPersonalBests(studentId),
    getLatestPhysicalSnapshot(studentId),
    getDistinctEvents(studentId),
  ]);
  return { student, personalBests, latestPhysical, events };
}
