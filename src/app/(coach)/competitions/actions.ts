"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export async function createCompetitionAction(formData: FormData) {
  const user = await requireCoachSession();
  const competition = await prisma.competition.create({
    data: {
      name: String(formData.get("name") ?? ""),
      date: new Date(String(formData.get("date"))),
      location: String(formData.get("location") ?? "") || null,
    },
  });
  await logAudit({ userId: user.id, action: "CREATE", entityType: "Competition", entityId: competition.id });
  revalidatePath("/competitions");
}

export async function addCompetitionResultAction(formData: FormData) {
  const user = await requireCoachSession();
  const resultSecondsRaw = formData.get("resultSeconds");
  const result = await prisma.competitionResult.create({
    data: {
      studentId: String(formData.get("studentId")),
      competitionId: String(formData.get("competitionId")),
      event: String(formData.get("event") ?? ""),
      resultSeconds: resultSecondsRaw ? Number(resultSecondsRaw) : null,
      placement: formData.get("placement") ? Number(formData.get("placement")) : null,
      raceObservation: String(formData.get("raceObservation") ?? "") || null,
      qualificationTarget: String(formData.get("qualificationTarget") ?? "") || null,
      approvedForParent: true,
    },
  });
  await logAudit({ userId: user.id, action: "CREATE", entityType: "CompetitionResult", entityId: result.id });
  revalidatePath("/competitions");
}
