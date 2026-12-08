"use server";

import { revalidatePath } from "next/cache";
import { requireCoachSession } from "@/lib/session";
import { resetUserPassword } from "@/lib/account";

export interface ResetPasswordResult {
  error: string | null;
  newPassword: string | null;
}

/** Coach/admin only. Issues a brand-new random password for another user — nobody can ever recover an old one. */
export async function resetUserPasswordAction(targetUserId: string): Promise<ResetPasswordResult> {
  try {
    const coach = await requireCoachSession();
    const newPassword = await resetUserPassword(coach.id, targetUserId);
    revalidatePath("/settings");
    return { error: null, newPassword };
  } catch (err) {
    console.error("resetUserPasswordAction failed:", err);
    return { error: "Could not reset that user's password.", newPassword: null };
  }
}
