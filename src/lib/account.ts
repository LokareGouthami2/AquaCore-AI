/**
 * Self-service and coach-admin account actions: changing your own password,
 * and (coach-only) resetting another user's password. Passwords are always
 * bcrypt-hashed at rest — nobody, including the coach, can ever see a
 * user's existing password; a "reset" issues a brand-new one instead.
 */
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { Role } from "@prisma/client";

export class AccountError extends Error {}

function assertNotPublicDemo() {
  if (process.env.PUBLIC_DEMO === "true") {
    throw new AccountError("Account changes are disabled in the shared public demo.");
  }
}

export async function changeOwnPassword(userId: string, currentPassword: string, newPassword: string) {
  assertNotPublicDemo();
  if (newPassword.length < 8) {
    throw new AccountError("New password must be at least 8 characters.");
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AccountError("Current password is incorrect.");

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  await logAudit({ userId, action: "CHANGE_PASSWORD", entityType: "User", entityId: userId });
}

/** Coach/admin only — generates and sets a new random password for another user, returned once. */
export async function resetUserPassword(actingUserId: string, targetUserId: string): Promise<string> {
  assertNotPublicDemo();
  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  await prisma.user.update({ where: { id: targetUserId }, data: { passwordHash } });
  await logAudit({
    userId: actingUserId,
    action: "RESET_PASSWORD",
    entityType: "User",
    entityId: targetUserId,
    diff: { note: "Password reset by coach/admin; new value shown once and not stored in plaintext anywhere." },
  });
  return tempPassword;
}

/**
 * Coach/admin only — creates a real login for a real student that already
 * exists (e.g. from an Excel roster upload). A STUDENT-role account is the
 * student's own 1:1 login; a PARENT-role account can be linked to more than
 * one child, so calling this again with a different email for the same
 * student just adds another parent, it never replaces one.
 */
export async function createLoginForStudent(
  actingUserId: string,
  studentId: string,
  role: "PARENT" | "STUDENT",
  email: string,
  name: string,
): Promise<string> {
  assertNotPublicDemo();
  const student = await prisma.student.findUniqueOrThrow({ where: { id: studentId } });

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes("@")) throw new AccountError("Enter a valid email address.");
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) throw new AccountError(`A user with the email ${normalizedEmail} already exists.`);

  if (role === "STUDENT" && student.userId) {
    throw new AccountError(`${student.name} already has a student login.`);
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const user = await prisma.user.create({
    data: { role: role === "PARENT" ? Role.PARENT : Role.STUDENT, email: normalizedEmail, passwordHash, name: name.trim() || student.name },
  });

  if (role === "STUDENT") {
    await prisma.student.update({ where: { id: studentId }, data: { userId: user.id } });
  } else {
    await prisma.parentStudentLink.create({ data: { parentId: user.id, studentId } });
  }

  await logAudit({
    userId: actingUserId,
    action: "CREATE_LOGIN",
    entityType: "User",
    entityId: user.id,
    diff: { role, studentId, email: normalizedEmail, note: "Password shown once and not stored in plaintext anywhere." },
  });

  return tempPassword;
}

function generateTempPassword(): string {
  const words = ["Wave", "Splash", "Lane", "Stroke", "Tide", "Current", "Reef", "Coral"];
  const word = words[Math.floor(Math.random() * words.length)];
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${word}${digits}!`;
}
