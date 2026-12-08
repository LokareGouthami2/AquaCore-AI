"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { RecordSource, CorrectionStatus, GoalStatus, Gender, SwimmingLevel } from "@prisma/client";
import { createLoginForStudent, AccountError } from "@/lib/account";

type FormState = { error: string | null };

// --- Edit student profile (coach/admin — every editable field) -----------
const updateStudentSchema = z.object({
  studentId: z.string().min(1),
  studentCode: z.string().min(1),
  name: z.string().min(1),
  batch: z.string().optional(),
  gender: z.nativeEnum(Gender).optional(),
  swimmingLevel: z.nativeEnum(SwimmingLevel),
  dob: z.string().optional(),
  experienceYears: z.coerce.number().optional(),
  mainStrokes: z.string().optional(), // comma-separated
  mainEvents: z.string().optional(), // comma-separated
  notes: z.string().optional(),
  active: z.coerce.boolean(),
});

export async function updateStudentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();

  const parsed = updateStudentSchema.safeParse({
    studentId: formData.get("studentId"),
    studentCode: formData.get("studentCode"),
    name: formData.get("name"),
    batch: formData.get("batch") || undefined,
    gender: formData.get("gender") || undefined,
    swimmingLevel: formData.get("swimmingLevel"),
    dob: formData.get("dob") || undefined,
    experienceYears: formData.get("experienceYears") || undefined,
    mainStrokes: formData.get("mainStrokes") || undefined,
    mainEvents: formData.get("mainEvents") || undefined,
    notes: formData.get("notes") || undefined,
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const before = await prisma.student.findUniqueOrThrow({ where: { id: d.studentId } });

  const codeOwner = await prisma.student.findUnique({ where: { studentCode: d.studentCode } });
  if (codeOwner && codeOwner.id !== d.studentId) {
    return { error: `Student ID ${d.studentCode} is already used by ${codeOwner.name}.` };
  }

  const after = await prisma.student.update({
    where: { id: d.studentId },
    data: {
      studentCode: d.studentCode,
      name: d.name,
      batch: d.batch || null,
      gender: d.gender ?? null,
      swimmingLevel: d.swimmingLevel,
      dob: d.dob ? new Date(d.dob) : null,
      experienceYears: d.experienceYears,
      mainStrokes: d.mainStrokes ? d.mainStrokes.split(",").map((s) => s.trim()).filter(Boolean) : [],
      mainEvents: d.mainEvents ? d.mainEvents.split(",").map((s) => s.trim()).filter(Boolean) : [],
      notes: d.notes || null,
      active: d.active,
    },
  });

  await logAudit(user.id, "UPDATE", "Student", d.studentId, {
    before: { studentCode: before.studentCode, name: before.name, batch: before.batch, active: before.active },
    after: { studentCode: after.studentCode, name: after.name, batch: after.batch, active: after.active },
  });

  revalidatePath(`/students/${d.studentId}`);
  revalidatePath("/students");
  return { error: null };
}

async function logAudit(userId: string, action: string, entityType: string, entityId: string, diff?: unknown) {
  await prisma.auditLog.create({ data: { userId, action, entityType, entityId, diff: diff as never } });
}

// --- Coach observation ------------------------------------------------
const observationSchema = z.object({
  studentId: z.string().min(1),
  date: z.string().min(1),
  effortRating: z.coerce.number().min(1).max(5).optional(),
  disciplineRating: z.coerce.number().min(1).max(5).optional(),
  focusRating: z.coerce.number().min(1).max(5).optional(),
  note: z.string().optional(),
  technicalProblem: z.string().optional(),
});

export async function addObservationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();
  const parsed = observationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const obs = await prisma.coachObservation.create({
    data: {
      studentId: d.studentId,
      date: new Date(d.date),
      effortRating: d.effortRating,
      disciplineRating: d.disciplineRating,
      focusRating: d.focusRating,
      note: d.note,
      technicalProblem: d.technicalProblem,
      authorUserId: user.id,
    },
  });
  await logAudit(user.id, "CREATE", "CoachObservation", obs.id);
  revalidatePath(`/students/${d.studentId}`);
  return { error: null };
}

// --- Goal ---------------------------------------------------------------
const goalSchema = z.object({
  studentId: z.string().min(1),
  description: z.string().min(1),
  targetEvent: z.string().optional(),
  targetValueSeconds: z.coerce.number().optional(),
  targetDate: z.string().optional(),
});

export async function addGoalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();
  const parsed = goalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const goal = await prisma.goal.create({
    data: {
      studentId: d.studentId,
      description: d.description,
      targetEvent: d.targetEvent || undefined,
      targetValueSeconds: d.targetValueSeconds,
      targetDate: d.targetDate ? new Date(d.targetDate) : undefined,
      status: GoalStatus.ACTIVE,
      authorUserId: user.id,
    },
  });
  await logAudit(user.id, "CREATE", "Goal", goal.id);
  revalidatePath(`/students/${d.studentId}`);
  return { error: null };
}

export async function updateGoalStatusAction(studentId: string, goalId: string, status: GoalStatus) {
  const user = await requireCoachSession();
  await prisma.goal.update({ where: { id: goalId }, data: { status } });
  await logAudit(user.id, "UPDATE", "Goal", goalId, { status });
  revalidatePath(`/students/${studentId}`);
}

// --- Correction -----------------------------------------------------------
const correctionSchema = z.object({
  studentId: z.string().min(1),
  date: z.string().min(1),
  description: z.string().min(1),
});

export async function addCorrectionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();
  const parsed = correctionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const correction = await prisma.correction.create({
    data: {
      studentId: d.studentId,
      date: new Date(d.date),
      description: d.description,
      status: CorrectionStatus.OPEN,
      authorUserId: user.id,
    },
  });
  await logAudit(user.id, "CREATE", "Correction", correction.id);
  revalidatePath(`/students/${d.studentId}`);
  return { error: null };
}

export async function resolveCorrectionAction(studentId: string, correctionId: string) {
  const user = await requireCoachSession();
  await prisma.correction.update({
    where: { id: correctionId },
    data: { status: CorrectionStatus.RESOLVED, resolvedAt: new Date() },
  });
  await logAudit(user.id, "UPDATE", "Correction", correctionId, { status: "RESOLVED" });
  revalidatePath(`/students/${studentId}`);
}

// --- Daily entry (coach full control: timing, physical, load, sleep) ------
const dailyEntrySchema = z.object({
  studentId: z.string().min(1),
  date: z.string().min(1),
  event: z.string().optional(),
  timingSeconds: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  weight: z.coerce.number().optional(),
  physicalLoad: z.coerce.number().min(0).max(10).optional(),
  mentalLoad: z.coerce.number().min(0).max(10).optional(),
  sleepHours: z.coerce.number().min(0).max(24).optional(),
});

export async function addDailyEntryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();
  const parsed = dailyEntrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  const date = new Date(d.date);

  if (d.event && d.timingSeconds != null) {
    const t = await prisma.eventTiming.create({
      data: {
        studentId: d.studentId,
        event: d.event,
        timingSeconds: d.timingSeconds,
        date,
        source: RecordSource.MANUAL_COACH_ENTRY,
        authorUserId: user.id,
      },
    });
    await logAudit(user.id, "CREATE", "EventTiming", t.id);
  }

  const hasPhysical = [d.height, d.weight, d.physicalLoad, d.mentalLoad, d.sleepHours].some((v) => v != null);
  if (hasPhysical) {
    const p = await prisma.physicalRecord.create({
      data: {
        studentId: d.studentId,
        date,
        height: d.height,
        weight: d.weight,
        physicalLoad: d.physicalLoad,
        mentalLoad: d.mentalLoad,
        sleepHours: d.sleepHours,
        source: RecordSource.MANUAL_COACH_ENTRY,
        authorUserId: user.id,
      },
    });
    await logAudit(user.id, "CREATE", "PhysicalRecord", p.id);
  }

  revalidatePath(`/students/${d.studentId}`);
  return { error: null };
}

// --- Login creation (coach-issued, for real students only) ----------------
export async function createLoginAction(
  studentId: string,
  role: "PARENT" | "STUDENT",
  email: string,
  name: string,
): Promise<{ newPassword: string; error: null } | { newPassword: null; error: string }> {
  const user = await requireCoachSession();
  try {
    const newPassword = await createLoginForStudent(user.id, studentId, role, email, name);
    revalidatePath(`/students/${studentId}`);
    return { newPassword, error: null };
  } catch (err) {
    if (err instanceof AccountError) return { newPassword: null, error: err.message };
    console.error(err);
    return { newPassword: null, error: "Failed to create login." };
  }
}
