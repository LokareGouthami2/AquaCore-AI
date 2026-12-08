"use server";

import { getSessionUser } from "@/lib/session";
import { changeOwnPassword, AccountError } from "@/lib/account";

export interface ChangePasswordState {
  error: string | null;
  success: boolean;
}

/** Self-service password change — available to every role from their own Settings page. */
export async function changePasswordAction(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const user = await getSessionUser();
  if (!user) return { error: "You must be signed in.", success: false };

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "Fill in both your current and new password.", success: false };
  }
  if (newPassword !== confirmPassword) {
    return { error: "New password and confirmation don't match.", success: false };
  }

  try {
    await changeOwnPassword(user.id, currentPassword, newPassword);
    return { error: null, success: true };
  } catch (err) {
    if (err instanceof AccountError) return { error: err.message, success: false };
    console.error("changePasswordAction failed:", err);
    return { error: "Could not update your password. Try again.", success: false };
  }
}
