"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { Gender, SwimmingLevel } from "@prisma/client";

const createStudentSchema = z.object({
  studentCode: z.string().min(1),
  name: z.string().min(1),
  batch: z.string().optional(),
  gender: z.nativeEnum(Gender).optional(),
  swimmingLevel: z.nativeEnum(SwimmingLevel).optional(),
  dob: z.string().optional(),
  mainStrokes: z.string().optional(), // comma-separated
  mainEvents: z.string().optional(), // comma-separated
});

export interface StudentFormState {
  error: string | null;
  studentId?: string;
}

export async function createStudentAction(_prev: StudentFormState, formData: FormData): Promise<StudentFormState> {
  const user = await requireCoachSession();

  const parsed = createStudentSchema.safeParse({
    studentCode: formData.get("studentCode"),
    name: formData.get("name"),
    batch: formData.get("batch") || undefined,
    gender: formData.get("gender") || undefined,
    swimmingLevel: formData.get("swimmingLevel") || undefined,
    dob: formData.get("dob") || undefined,
    mainStrokes: formData.get("mainStrokes") || undefined,
    mainEvents: formData.get("mainEvents") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const data = parsed.data;

  const existing = await prisma.student.findUnique({ where: { studentCode: data.studentCode } });
  if (existing) {
    return { error: `Student ID ${data.studentCode} already exists.` };
  }

  const student = await prisma.student.create({
    data: {
      studentCode: data.studentCode,
      name: data.name,
      batch: data.batch,
      gender: data.gender,
      swimmingLevel: data.swimmingLevel ?? SwimmingLevel.BEGINNER,
      dob: data.dob ? new Date(data.dob) : undefined,
      mainStrokes: data.mainStrokes ? data.mainStrokes.split(",").map((s) => s.trim()).filter(Boolean) : [],
      mainEvents: data.mainEvents ? data.mainEvents.split(",").map((s) => s.trim()).filter(Boolean) : [],
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "CREATE",
      entityType: "Student",
      entityId: student.id,
      diff: { after: { name: student.name, studentCode: student.studentCode } },
    },
  });

  revalidatePath("/students");
  return { error: null, studentId: student.id };
}
