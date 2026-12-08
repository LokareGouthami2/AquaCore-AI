"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { FaultSeverity, CorrectionStatus } from "@prisma/client";

type FormState = { error: string | null };

const faultSchema = z.object({
  analysisId: z.string().min(1),
  studentId: z.string().min(1),
  faultType: z.string().min(1),
  severity: z.nativeEnum(FaultSeverity),
  timestampInVideo: z.coerce.number().min(0),
  note: z.string().optional(),
  createCorrection: z.string().optional(), // "on" checkbox value
});

export async function addFaultAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoachSession();
  const parsed = faultSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  let correctionId: string | undefined;
  if (d.createCorrection === "on") {
    const correction = await prisma.correction.create({
      data: {
        studentId: d.studentId,
        date: new Date(),
        description: `${d.faultType} (${d.severity.toLowerCase()}) tagged in StrokeLab at ${d.timestampInVideo.toFixed(1)}s${d.note ? ` — ${d.note}` : ""}`,
        status: CorrectionStatus.OPEN,
        relatedStrokeLabAnalysisId: d.analysisId,
        authorUserId: user.id,
      },
    });
    correctionId = correction.id;
  }

  const fault = await prisma.strokeLabFault.create({
    data: {
      analysisId: d.analysisId,
      faultType: d.faultType,
      severity: d.severity,
      timestampInVideo: d.timestampInVideo,
      note: d.note,
      taggedByUserId: user.id,
      correctionId,
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "CREATE", entityType: "StrokeLabFault", entityId: fault.id },
  });

  revalidatePath(`/stroke-lab`);
  return { error: null };
}
