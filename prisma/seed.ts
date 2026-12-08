/**
 * AquaCore AI demo seed.
 *
 * Run with `npm run seed` (wraps `prisma db seed` -> tsx prisma/seed.ts).
 * Produces:
 *  - 1 coach/admin account
 *  - ~50 students across 5 batches, with parent + a few student accounts
 *  - 6 months of realistic, additive-only history (timings, physical/mental
 *    load, sleep, observations) for the 5 "hero" students (Rahul, Ananya,
 *    Vikram, Meera, Arjun), lighter history for the rest of the roster
 *  - competitions + results, corrections, goals
 *  - a sample completed Excel import batch
 *  - StrokeLab videos/analyses/faults for Rahul
 *  - AI insights + alerts derived from the generated data
 *  - one draft and one approved monthly report
 *  - a handful of audit log entries
 *
 * All dates are relative to `TODAY` below so re-running the seed always
 * produces a "currently active season" feel regardless of when it's run.
 */
import { PrismaClient, Role, Gender, SwimmingLevel, RecordSource, CorrectionStatus, GoalStatus, FaultSeverity, AlertSeverity, AlertType, InsightType, ResolvedStatus, ReportStatus, ProcessingStatus, ImportStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { putJson } from "../src/lib/storage";

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// deterministic PRNG so the seed is reproducible run-to-run
// ---------------------------------------------------------------------------
let seedState = 42;
function rand(): number {
  seedState = (seedState * 1103515245 + 12345) & 0x7fffffff;
  return seedState / 0x7fffffff;
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}
function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}
function pickMany<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) {
    out.push(copy.splice(randInt(0, copy.length - 1), 1)[0]);
  }
  return out;
}

const TODAY = new Date();
function daysAgo(n: number): Date {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - n);
  d.setHours(randInt(6, 19), randInt(0, 59), 0, 0);
  return d;
}

const PASSWORD = "AquaCore@123";

// ---------------------------------------------------------------------------
// name pools
// ---------------------------------------------------------------------------
const FIRST_NAMES_M = [
  "Rahul", "Vikram", "Arjun", "Aditya", "Karan", "Rohan", "Siddharth", "Aarav",
  "Vivaan", "Kabir", "Ishaan", "Dhruv", "Yash", "Nikhil", "Rajat", "Sameer",
  "Varun", "Aryan", "Krish", "Devansh", "Harsh", "Manav", "Pranav", "Raghav",
  "Tanish",
];
const FIRST_NAMES_F = [
  "Ananya", "Meera", "Diya", "Kavya", "Ishita", "Sanya", "Riya", "Anika",
  "Pooja", "Neha", "Priya", "Tara", "Aditi", "Simran", "Nisha", "Aisha",
  "Kritika", "Manya", "Sara", "Vanya", "Zara", "Anvi", "Myra", "Prisha",
  "Reyansh",
];
const LAST_NAMES = [
  "Sharma", "Verma", "Iyer", "Nair", "Reddy", "Gupta", "Kapoor", "Malhotra",
  "Menon", "Rao", "Joshi", "Chopra", "Bhatt", "Desai", "Kulkarni", "Pillai",
  "Agarwal", "Bose", "Chatterjee", "Mehta", "Patel", "Singh", "Das", "Pandey",
  "Krishnan",
];
const BATCHES = ["Morning Squad A", "Morning Squad B", "Evening Squad A", "Evening Squad B", "Elite Squad"];
const STROKES = ["Freestyle", "Backstroke", "Breaststroke", "Butterfly", "Individual Medley"];
const EVENTS = [
  "50m Freestyle", "100m Freestyle", "200m Freestyle", "400m Freestyle",
  "50m Backstroke", "100m Backstroke", "50m Breaststroke", "100m Breaststroke",
  "50m Butterfly", "100m Butterfly", "200m IM",
];
const FAULT_TYPES = [
  "Late breath rotation", "Crossover entry", "Dropped elbow on catch",
  "Over-rotation on breathing side", "Narrow kick amplitude", "Early breakout",
  "Asymmetric recovery", "Head lift on breath",
];
const TECH_PROBLEMS = [
  "Crossover on freestyle entry", "Late breath timing", "Weak kick amplitude",
  "Dropped elbow on catch phase", "Over-gliding off the wall", "Uneven body roll",
];

// Baseline "world" per event in seconds, used to generate plausible timings
const EVENT_BASELINE_SECONDS: Record<string, number> = {
  "50m Freestyle": 32,
  "100m Freestyle": 68,
  "200m Freestyle": 150,
  "400m Freestyle": 320,
  "50m Backstroke": 38,
  "100m Backstroke": 80,
  "50m Breaststroke": 42,
  "100m Breaststroke": 90,
  "50m Butterfly": 36,
  "100m Butterfly": 78,
  "200m IM": 165,
};

async function main() {
  console.log("Seeding AquaCore AI demo data...");
  if (process.env.SEED_IF_EMPTY === "true" && await prisma.user.count() > 0) {
    console.log("Existing accounts found; skipping demo seed to preserve data.");
    return;
  }

  // -------------------------------------------------------------------
  // wipe (dev-only, FK-safe order)
  // -------------------------------------------------------------------
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.monthlyReport.deleteMany(),
    prisma.alert.deleteMany(),
    prisma.aIInsight.deleteMany(),
    prisma.strokeLabFault.deleteMany(),
    prisma.strokeLabAnalysis.deleteMany(),
    prisma.strokeLabVideo.deleteMany(),
    prisma.competitionResult.deleteMany(),
    prisma.competition.deleteMany(),
    prisma.correction.deleteMany(),
    prisma.goal.deleteMany(),
    prisma.coachObservation.deleteMany(),
    prisma.physicalRecord.deleteMany(),
    prisma.eventTiming.deleteMany(),
    prisma.excelImportBatch.deleteMany(),
    prisma.parentStudentLink.deleteMany(),
    prisma.student.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // -------------------------------------------------------------------
  // coach/admin
  // -------------------------------------------------------------------
  const coach = await prisma.user.create({
    data: {
      role: Role.COACH_ADMIN,
      email: "coach@aquacore.ai",
      passwordHash,
      name: "Coach Vishal Menon",
    },
  });

  // -------------------------------------------------------------------
  // students — 5 "hero" students + 45 roster fillers = 50
  // -------------------------------------------------------------------
  type HeroDef = { name: string; gender: Gender; level: SwimmingLevel; batch: string };
  const heroes: HeroDef[] = [
    { name: "Rahul Sharma", gender: Gender.MALE, level: SwimmingLevel.COMPETITIVE, batch: "Elite Squad" },
    { name: "Ananya Iyer", gender: Gender.FEMALE, level: SwimmingLevel.ADVANCED, batch: "Elite Squad" },
    { name: "Vikram Reddy", gender: Gender.MALE, level: SwimmingLevel.ADVANCED, batch: "Morning Squad A" },
    { name: "Meera Nair", gender: Gender.FEMALE, level: SwimmingLevel.INTERMEDIATE, batch: "Evening Squad A" },
    { name: "Arjun Kapoor", gender: Gender.MALE, level: SwimmingLevel.COMPETITIVE, batch: "Elite Squad" },
  ];

  const studentDefs: { name: string; gender: Gender; level: SwimmingLevel; batch: string }[] = [...heroes];
  const usedNames = new Set(heroes.map((h) => h.name));
  while (studentDefs.length < 50) {
    const gender = rand() > 0.5 ? Gender.MALE : Gender.FEMALE;
    const first = pick(gender === Gender.MALE ? FIRST_NAMES_M : FIRST_NAMES_F);
    const last = pick(LAST_NAMES);
    const name = `${first} ${last}`;
    if (usedNames.has(name)) continue;
    usedNames.add(name);
    studentDefs.push({
      name,
      gender,
      level: pick(Object.values(SwimmingLevel)),
      batch: pick(BATCHES),
    });
  }

  const students = [];
  for (let i = 0; i < studentDefs.length; i++) {
    const def = studentDefs[i];
    const code = `S${String(i + 1).padStart(3, "0")}`;
    const ageYears = randInt(9, 18);
    const dob = new Date(TODAY);
    dob.setFullYear(dob.getFullYear() - ageYears);
    dob.setMonth(randInt(0, 11), randInt(1, 28));

    const student = await prisma.student.create({
      data: {
        studentCode: code,
        name: def.name,
        dob,
        gender: def.gender,
        batch: def.batch,
        swimmingLevel: def.level,
        experienceYears: Math.round((ageYears - randInt(6, 8)) * 10) / 10 > 0
          ? Math.round((ageYears - randInt(6, 8)) * 10) / 10
          : 1,
        mainStrokes: pickMany(STROKES, randInt(1, 3)),
        mainEvents: pickMany(EVENTS, randInt(2, 4)),
        active: true,
      },
    });
    students.push({ student, def, isHero: i < heroes.length });
  }

  console.log(`Created ${students.length} students.`);

  // -------------------------------------------------------------------
  // parent + student portal accounts for the 5 heroes
  // -------------------------------------------------------------------
  for (const { student, isHero } of students) {
    if (!isHero) continue;
    const slug = student.name.split(" ")[0].toLowerCase();
    const parentUser = await prisma.user.create({
      data: {
        role: Role.PARENT,
        email: `parent.${slug}@aquacore.ai`,
        passwordHash,
        name: `${student.name.split(" ")[0]}'s Parent`,
      },
    });
    await prisma.parentStudentLink.create({
      data: { parentId: parentUser.id, studentId: student.id },
    });

    const studentUser = await prisma.user.create({
      data: {
        role: Role.STUDENT,
        email: `student.${slug}@aquacore.ai`,
        passwordHash,
        name: student.name,
      },
    });
    await prisma.student.update({
      where: { id: student.id },
      data: { userId: studentUser.id },
    });
  }

  // -------------------------------------------------------------------
  // sample Excel import batch (so Upload Data history isn't empty)
  // -------------------------------------------------------------------
  const importBatch = await prisma.excelImportBatch.create({
    data: {
      filename: "june_2026_training_log.xlsx",
      storageUrl: "/uploads/imports/demo-seed-placeholder.xlsx",
      uploadedByUserId: coach.id,
      uploadedAt: daysAgo(45),
      status: ImportStatus.DONE,
      totalRecords: 120,
      successCount: 116,
      errorCount: 4,
      columnMapping: {
        "Student ID": "studentCode",
        "Event": "event",
        "Timing": "timingSeconds",
        "Date": "date",
        "Weight (kg)": "weight",
        "Height (cm)": "height",
        "Sleep (hrs)": "sleepHours",
      },
      errorLog: [
        { row: 12, error: "Unknown studentCode 'S999'", rawData: { "Student ID": "S999" } },
        { row: 45, error: "Timing could not be parsed: 'DNF'", rawData: { Timing: "DNF" } },
        { row: 61, error: "Missing required field: Date", rawData: {} },
        { row: 88, error: "Duplicate row for same student/event/date", rawData: {} },
      ],
      processedAt: daysAgo(45),
    },
  });

  // -------------------------------------------------------------------
  // history: EventTiming, PhysicalRecord, CoachObservation
  // heroes get ~26 weeks of history; the rest get a sparser 4-8 touchpoints
  // -------------------------------------------------------------------
  for (const { student, isHero } of students) {
    const events = student.mainEvents.length ? student.mainEvents : pickMany(EVENTS, 2);
    const weeks = isHero ? 26 : randInt(4, 8);
    const stepDays = isHero ? 7 : randInt(14, 28);

    // per-event improving trend with noise: start slower, trend faster
    const startOffsets: Record<string, number> = {};
    for (const ev of events) startOffsets[ev] = 1 + rand() * 0.06; // 1-6% slower than baseline at week 0

    for (let w = weeks; w >= 0; w--) {
      const date = daysAgo(w * stepDays);
      const progress = 1 - w / weeks; // 0 -> 1 over the season

      for (const ev of events) {
        // not every event trains every week
        if (rand() > (isHero ? 0.75 : 0.5)) continue;
        const baseline = EVENT_BASELINE_SECONDS[ev] ?? 60;
        const startMultiplier = startOffsets[ev];
        const improvement = startMultiplier - progress * (startMultiplier - 1) * 0.9; // converges toward ~1.0x-1.1x
        const noise = (rand() - 0.5) * baseline * 0.015;
        const timingSeconds = Math.max(baseline * 0.85, baseline * improvement + noise);

        await prisma.eventTiming.create({
          data: {
            studentId: student.id,
            event: ev,
            timingSeconds: Math.round(timingSeconds * 100) / 100,
            date,
            source: w % 6 === 0 ? RecordSource.COACH_UPLOAD : RecordSource.MANUAL_COACH_ENTRY,
            meetName: w % 10 === 0 ? "Intra-club Time Trial" : null,
            authorUserId: coach.id,
            importBatchId: w % 6 === 0 ? importBatch.id : null,
          },
        });
      }

      // physical record ~once per timing touchpoint
      if (rand() > 0.15) {
        const physicalLoad = Math.min(10, Math.max(1, 5 + Math.sin(w / 3) * 2 + (rand() - 0.5) * 2));
        const mentalLoad = Math.min(10, Math.max(1, 4 + Math.cos(w / 4) * 2 + (rand() - 0.5) * 2));
        const sleepHours = Math.min(10, Math.max(4, 7.5 - physicalLoad * 0.15 + (rand() - 0.5) * 1.2));
        const fromParent = !isHero && rand() > 0.6;

        await prisma.physicalRecord.create({
          data: {
            studentId: student.id,
            date,
            height: 120 + (student.dob ? (TODAY.getFullYear() - student.dob.getFullYear()) * 4 : 40) + randInt(-3, 3),
            weight: 30 + (student.dob ? (TODAY.getFullYear() - student.dob.getFullYear()) * 2.2 : 20) + randInt(-3, 3),
            bodyMeasurements: { armSpanCm: randInt(140, 195) },
            physicalLoad: Math.round(physicalLoad * 10) / 10,
            mentalLoad: Math.round(mentalLoad * 10) / 10,
            sleepHours: Math.round(sleepHours * 10) / 10,
            source: fromParent ? RecordSource.PARENT_ENTRY : (w % 6 === 0 ? RecordSource.COACH_UPLOAD : RecordSource.MANUAL_COACH_ENTRY),
            authorUserId: coach.id,
            importBatchId: !fromParent && w % 6 === 0 ? importBatch.id : null,
          },
        });
      }

      // coach observation, less frequent
      if (rand() > (isHero ? 0.55 : 0.8)) {
        await prisma.coachObservation.create({
          data: {
            studentId: student.id,
            date,
            effortRating: randInt(2, 5),
            disciplineRating: randInt(2, 5),
            focusRating: randInt(2, 5),
            attendance: rand() > 0.1,
            note: rand() > 0.5 ? "Solid session, good energy throughout." : "Needs to work on pacing in back half of sets.",
            technicalProblem: rand() > 0.6 ? pick(TECH_PROBLEMS) : null,
            authorUserId: coach.id,
            visibleToParent: true,
          },
        });
      }
    }
  }

  console.log("Seeded history records.");

  // -------------------------------------------------------------------
  // corrections + goals
  // -------------------------------------------------------------------
  for (const { student, isHero } of students) {
    if (!isHero && rand() > 0.4) continue;
    const nCorrections = isHero ? randInt(2, 4) : randInt(0, 2);
    for (let i = 0; i < nCorrections; i++) {
      const resolved = rand() > 0.45;
      await prisma.correction.create({
        data: {
          studentId: student.id,
          date: daysAgo(randInt(5, 150)),
          description: `${pick(TECH_PROBLEMS)} — flagged during ${pick(STROKES)} set.`,
          status: resolved ? CorrectionStatus.RESOLVED : CorrectionStatus.OPEN,
          resolvedAt: resolved ? daysAgo(randInt(0, 4)) : null,
          authorUserId: coach.id,
        },
      });
    }

    await prisma.goal.create({
      data: {
        studentId: student.id,
        description: `Break ${(EVENT_BASELINE_SECONDS[student.mainEvents[0]] ?? 60).toFixed(0)}s barrier in ${student.mainEvents[0] ?? "50m Freestyle"}`,
        targetEvent: student.mainEvents[0] ?? "50m Freestyle",
        targetValueSeconds: (EVENT_BASELINE_SECONDS[student.mainEvents[0]] ?? 60) * 0.97,
        targetDate: (() => { const d = new Date(TODAY); d.setDate(d.getDate() + randInt(30, 120)); return d; })(),
        status: GoalStatus.ACTIVE,
        authorUserId: coach.id,
      },
    });
  }

  // -------------------------------------------------------------------
  // competitions + results
  // -------------------------------------------------------------------
  const competitionDefs = [
    { name: "District Age Group Championship", daysBack: 120, location: "City Aquatic Centre" },
    { name: "State Summer Invitational", daysBack: 75, location: "State Sports Complex" },
    { name: "Inter-Club Relay Meet", daysBack: 30, location: "Riverside Pool" },
    { name: "Regional Qualifiers", daysBack: 5, location: "City Aquatic Centre" },
  ];
  const competitions = [];
  for (const c of competitionDefs) {
    competitions.push(
      await prisma.competition.create({
        data: { name: c.name, date: daysAgo(c.daysBack), location: c.location },
      }),
    );
  }

  for (const { student, isHero } of students) {
    if (!isHero && rand() > 0.5) continue;
    for (const comp of competitions) {
      if (rand() > (isHero ? 0.8 : 0.4)) continue;
      const event = pick(student.mainEvents.length ? student.mainEvents : EVENTS);
      const baseline = EVENT_BASELINE_SECONDS[event] ?? 60;
      await prisma.competitionResult.create({
        data: {
          studentId: student.id,
          competitionId: comp.id,
          event,
          resultSeconds: Math.round((baseline * (0.98 + rand() * 0.08)) * 100) / 100,
          placement: randInt(1, 24),
          raceObservation: rand() > 0.5 ? "Strong back half, needs a faster turn." : "Good start, lost momentum after the flip turn.",
          qualificationTarget: rand() > 0.7 ? `Sub ${(baseline * 0.95).toFixed(1)}s for State cut` : null,
          approvedForParent: true,
        },
      });
    }
  }

  console.log("Seeded competitions + results, corrections, goals.");

  // -------------------------------------------------------------------
  // StrokeLab: 2 DONE analyses + 1 PENDING for Rahul, showing pipeline states
  // -------------------------------------------------------------------
  const rahul = students.find((s) => s.student.name === "Rahul Sharma")!.student;

  async function seedStrokeLabVideo(daysBack: number, tempo: number, roll: number, breathing: number, symmetry: number) {
    const video = await prisma.strokeLabVideo.create({
      data: {
        studentId: rahul.id,
        event: "Freestyle",
        storageUrl: "/uploads/stroke-lab/demo-placeholder.mp4",
        durationSeconds: 32,
        frameRate: 30,
        processingStatus: ProcessingStatus.DONE,
        uploadedByUserId: coach.id,
        uploadedAt: daysAgo(daysBack),
      },
    });
    // fabricate a tiny landmark stream so the storage abstraction + skeleton
    // overlay UI have something real to point at in the demo
    const landmarks = Array.from({ length: 30 }, (_, frame) => ({
      frame,
      tSec: frame / 30,
      // MediaPipe Pose has 33 landmarks; we only fabricate a few key ones for demo seed
      points: {
        leftShoulder: { x: 0.4 + Math.sin(frame / 5) * 0.02, y: 0.3, z: 0 },
        rightShoulder: { x: 0.6 + Math.sin(frame / 5 + 1) * 0.02, y: 0.3, z: 0 },
        leftWrist: { x: 0.3 + Math.sin(frame / 4) * 0.15, y: 0.35 + Math.cos(frame / 4) * 0.1, z: 0 },
        rightWrist: { x: 0.7 + Math.sin(frame / 4 + Math.PI) * 0.15, y: 0.35 + Math.cos(frame / 4 + Math.PI) * 0.1, z: 0 },
        leftHip: { x: 0.42, y: 0.55, z: 0 },
        rightHip: { x: 0.58, y: 0.55, z: 0 },
      },
    }));
    const stored = await putJson("stroke-lab/landmarks", landmarks);

    const analysis = await prisma.strokeLabAnalysis.create({
      data: {
        videoId: video.id,
        strokeTempoHz: tempo,
        bodyRollDeg: roll,
        breathingRatePerMin: breathing,
        recoverySymmetryPct: symmetry,
        landmarkDataUrl: stored.url,
        frameCount: landmarks.length,
        generatedAt: daysAgo(daysBack),
      },
    });
    return { video, analysis };
  }

  const older = await seedStrokeLabVideo(60, 0.82, 24, 13, 78);
  // A second, more recent video for the same student — gives the
  // StrokeLab "compare" view two analyses to show side by side.
  await seedStrokeLabVideo(10, 0.91, 11, 15, 93);

  await prisma.strokeLabFault.create({
    data: {
      analysisId: older.analysis.id,
      faultType: pick(FAULT_TYPES),
      severity: FaultSeverity.MODERATE,
      timestampInVideo: 8.4,
      note: "Noticeable asymmetry entering recovery on the right arm.",
      taggedByUserId: coach.id,
    },
  });

  const correctionForFault = await prisma.correction.create({
    data: {
      studentId: rahul.id,
      date: daysAgo(55),
      description: "Right-arm recovery symmetry drill: high-elbow recovery focus, 4x/week.",
      status: CorrectionStatus.RESOLVED,
      resolvedAt: daysAgo(12),
      relatedStrokeLabAnalysisId: older.analysis.id,
      authorUserId: coach.id,
    },
  });

  await prisma.strokeLabFault.update({
    where: { id: (await prisma.strokeLabFault.findFirstOrThrow({ where: { analysisId: older.analysis.id } })).id },
    data: { correctionId: correctionForFault.id },
  });

  await prisma.strokeLabVideo.create({
    data: {
      studentId: rahul.id,
      event: "Butterfly",
      storageUrl: "/uploads/stroke-lab/demo-pending-placeholder.mp4",
      processingStatus: ProcessingStatus.PENDING,
      uploadedByUserId: coach.id,
      uploadedAt: daysAgo(1),
    },
  });

  console.log("Seeded StrokeLab demo pipeline (2 DONE, 1 PENDING) for Rahul.");

  // -------------------------------------------------------------------
  // AI insights + alerts, derived from what we just generated
  // -------------------------------------------------------------------
  for (const { student, isHero } of students) {
    if (!isHero && rand() > 0.3) continue;

    const recentPhysical = await prisma.physicalRecord.findMany({
      where: { studentId: student.id },
      orderBy: { date: "desc" },
      take: 4,
    });
    const avgLoad = recentPhysical.length
      ? recentPhysical.reduce((s, r) => s + (r.physicalLoad ?? 0), 0) / recentPhysical.length
      : 0;
    const avgSleep = recentPhysical.length
      ? recentPhysical.reduce((s, r) => s + (r.sleepHours ?? 0), 0) / recentPhysical.length
      : 0;

    if (avgLoad >= 7.5) {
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
    } else if (avgSleep > 0 && avgSleep <= 6) {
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
    }

    const openCorrections = await prisma.correction.findMany({
      where: { studentId: student.id, status: CorrectionStatus.OPEN },
    });
    if (openCorrections.length >= 2) {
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
    }

    if (isHero) {
      const timings = await prisma.eventTiming.findMany({
        where: { studentId: student.id, event: student.mainEvents[0] },
        orderBy: { date: "asc" },
      });
      if (timings.length >= 4) {
        const first = timings[0];
        const last = timings[timings.length - 1];
        const pctChange = ((first.timingSeconds - last.timingSeconds) / first.timingSeconds) * 100;
        await prisma.aIInsight.create({
          data: {
            studentId: student.id,
            type: InsightType.TREND,
            severity: pctChange > 0 ? AlertSeverity.GOOD : AlertSeverity.NEEDS_ATTENTION,
            message:
              pctChange > 0
                ? `${student.name}'s ${first.event} time has improved ${pctChange.toFixed(1)}% over the recorded season (${first.timingSeconds.toFixed(2)}s → ${last.timingSeconds.toFixed(2)}s).`
                : `${student.name}'s ${first.event} time has slipped ${Math.abs(pctChange).toFixed(1)}% over the recorded season — worth a closer look.`,
            sourceDataRefs: { eventTimingIds: [first.id, last.id] },
            resolvedStatus: ResolvedStatus.OPEN,
          },
        });
      }
    }
  }

  console.log("Seeded AI insights + alerts.");

  // -------------------------------------------------------------------
  // monthly reports for Rahul: one approved (last month), one draft (this month)
  // -------------------------------------------------------------------
  const lastMonthDate = new Date(TODAY.getFullYear(), TODAY.getMonth() - 1, 1);
  await prisma.monthlyReport.create({
    data: {
      studentId: rahul.id,
      month: lastMonthDate.getMonth() + 1,
      year: lastMonthDate.getFullYear(),
      generatedContentJSON: {
        summary: "Rahul showed consistent improvement in freestyle sprint events this month, with physical load trending in a healthy range.",
        performance: "100m Freestyle improved from 71.2s to 68.9s across 4 recorded time trials.",
        lifestyle: "Average sleep 7.2h/night; physical load averaged 6.1/10.",
        coachNotes: "Strong effort and discipline ratings throughout. Recommend maintaining current taper structure.",
        corrections: "1 correction resolved (right-arm recovery symmetry drill).",
        competitions: "Placed top-10 in Inter-Club Relay Meet 100m Freestyle leg.",
      },
      coachEditedContentJSON: {
        summary: "Rahul showed consistent improvement in freestyle sprint events this month, with physical load trending in a healthy range. Great month overall.",
        performance: "100m Freestyle improved from 71.2s to 68.9s across 4 recorded time trials.",
        lifestyle: "Average sleep 7.2h/night; physical load averaged 6.1/10.",
        coachNotes: "Strong effort and discipline ratings throughout. Recommend maintaining current taper structure into next month's qualifiers.",
        corrections: "1 correction resolved (right-arm recovery symmetry drill).",
        competitions: "Placed top-10 in Inter-Club Relay Meet 100m Freestyle leg.",
      },
      status: ReportStatus.APPROVED,
      approvedByUserId: coach.id,
      approvedAt: daysAgo(3),
    },
  });

  await prisma.monthlyReport.create({
    data: {
      studentId: rahul.id,
      month: TODAY.getMonth() + 1,
      year: TODAY.getFullYear(),
      generatedContentJSON: {
        summary: "Draft — season progressing well so far this month; StrokeLab recovery symmetry has improved from 78% to 93% since the last correction was applied.",
        performance: "Trend data pending final week of the month.",
        lifestyle: "Sleep and load within normal range.",
        coachNotes: "",
        corrections: "0 open corrections.",
        competitions: "Regional Qualifiers result pending analysis.",
      },
      // coachEditedContentJSON intentionally omitted — defaults to null until the coach edits it
      status: ReportStatus.DRAFT,
    },
  });

  console.log("Seeded monthly reports for Rahul.");

  // -------------------------------------------------------------------
  // audit log
  // -------------------------------------------------------------------
  await prisma.auditLog.createMany({
    data: [
      {
        userId: coach.id,
        action: "IMPORT",
        entityType: "ExcelImportBatch",
        entityId: importBatch.id,
        diff: { totalRecords: 120, successCount: 116, errorCount: 4 },
        timestamp: daysAgo(45),
      },
      {
        userId: coach.id,
        action: "CREATE",
        entityType: "Student",
        entityId: rahul.id,
        diff: { after: { name: "Rahul Sharma", studentCode: rahul.studentCode } },
        timestamp: daysAgo(180),
      },
      {
        userId: coach.id,
        action: "APPROVE",
        entityType: "MonthlyReport",
        entityId: null,
        diff: { status: "APPROVED" },
        timestamp: daysAgo(3),
      },
    ],
  });

  console.log("Seed complete.");
  console.log("");
  console.log("Demo logins (password for all: " + PASSWORD + "):");
  console.log("  Coach:   coach@aquacore.ai");
  console.log("  Parent:  parent.rahul@aquacore.ai");
  console.log("  Student: student.rahul@aquacore.ai");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
