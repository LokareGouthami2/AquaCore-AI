"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireParentSession } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { RecordSource } from "@prisma/client";

type FormState = { error: string | null };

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

/**
 * Parents may only submit body measurements, event timings, physical/mental
 * load, and sleep hours — and only for their own linked child. Nothing else
 * (permission matrix: "Parent: can submit their own child's entries").
 * These rows are tagged PARENT_ENTRY and never overwrite coach data for the
 * same date/field — both stay visible, coach data takes precedence in
 * "official" views (see athlete profile History tab).
 */
export async function parentDailyEntryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, linkedStudentIds } = await requireParentSession();
  const parsed = dailyEntrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  if (!linkedStudentIds.includes(d.studentId)) {
    throw new ForbiddenError("You can only submit entries for your own linked child.");
  }

  const date = new Date(d.date);

  if (d.event && d.timingSeconds != null) {
    await prisma.eventTiming.create({
      data: {
        studentId: d.studentId,
        event: d.event,
        timingSeconds: d.timingSeconds,
        date,
        source: RecordSource.PARENT_ENTRY,
        authorUserId: user.id,
      },
    });
  }

  const hasPhysical = [d.height, d.weight, d.physicalLoad, d.mentalLoad, d.sleepHours].some((v) => v != null);
  if (hasPhysical) {
    await prisma.physicalRecord.create({
      data: {
        studentId: d.studentId,
        date,
        height: d.height,
        weight: d.weight,
        physicalLoad: d.physicalLoad,
        mentalLoad: d.mentalLoad,
        sleepHours: d.sleepHours,
        source: RecordSource.PARENT_ENTRY,
        authorUserId: user.id,
      },
    });
  }

  revalidatePath(`/portal/${d.studentId}`);
  return { error: null };
}
