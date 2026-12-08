"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachSession } from "@/lib/session";
import { ResolvedStatus } from "@prisma/client";

export async function resolveAlertAction(alertId: string) {
  await requireCoachSession();
  await prisma.alert.update({ where: { id: alertId }, data: { resolvedStatus: ResolvedStatus.RESOLVED } });
  revalidatePath("/alerts");
}
