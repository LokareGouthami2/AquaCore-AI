"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type LoginState = { error?: string } | undefined;

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
    return undefined;
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    // NextAuth throws a special redirect error on success — let it propagate.
    throw err;
  }
}


// These are the deliberately public fictional accounts, never arbitrary users.
// The server-side gate prevents this action from running in private deployments.
export async function demoLoginAction(formData: FormData): Promise<void> {
  if (process.env.PUBLIC_DEMO !== "true") {
    throw new Error("Demo sign-in is disabled.");
  }
  const role = formData.get("demoRole");
  const email =
    role === "coach" ? "coach@aquacore.ai" :
    role === "parent" ? "parent.rahul@aquacore.ai" :
    role === "student" ? "student.rahul@aquacore.ai" : null;
  if (!email) throw new Error("Unknown demo role.");
  await signIn("credentials", { email, password: "AquaCore@123", redirectTo: "/" });
}
