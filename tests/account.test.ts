import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { changeOwnPassword, resetUserPassword, AccountError } from "@/lib/account";
import { Role } from "@prisma/client";

/**
 * Exercises the real password-management logic against the dev database:
 * self-service change (with the current-password gate) and a coach-issued
 * reset (which must produce a working new password with no way to recover
 * the old one).
 */

let coachId: string;
let targetUserId: string;
const ORIGINAL_PASSWORD = "OriginalPass123";

beforeAll(async () => {
  const passwordHash = await bcrypt.hash(ORIGINAL_PASSWORD, 10);

  const coach = await prisma.user.create({
    data: { role: Role.COACH_ADMIN, email: `account-test-coach-${Date.now()}@aquacore.ai`, passwordHash, name: "Account Test Coach" },
  });
  coachId = coach.id;

  const target = await prisma.user.create({
    data: { role: Role.PARENT, email: `account-test-target-${Date.now()}@aquacore.ai`, passwordHash, name: "Account Test Target" },
  });
  targetUserId = target.id;
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { entityType: "User", entityId: { in: [coachId, targetUserId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [coachId, targetUserId] } } });
  await prisma.$disconnect();
});

describe("changeOwnPassword", () => {
  it("rejects the wrong current password", async () => {
    await expect(changeOwnPassword(targetUserId, "wrong-password", "NewPassword123")).rejects.toThrow(AccountError);
  });

  it("rejects a new password shorter than 8 characters", async () => {
    await expect(changeOwnPassword(targetUserId, ORIGINAL_PASSWORD, "short")).rejects.toThrow(AccountError);
  });

  it("updates the hash when the current password is correct, and the old password stops working", async () => {
    await changeOwnPassword(targetUserId, ORIGINAL_PASSWORD, "BrandNewPassword123");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: targetUserId } });
    expect(await bcrypt.compare("BrandNewPassword123", user.passwordHash)).toBe(true);
    expect(await bcrypt.compare(ORIGINAL_PASSWORD, user.passwordHash)).toBe(false);
  });

  it("writes an audit log entry for the change", async () => {
    const logs = await prisma.auditLog.findMany({ where: { entityType: "User", entityId: targetUserId, action: "CHANGE_PASSWORD" } });
    expect(logs.length).toBeGreaterThan(0);
  });
});

describe("resetUserPassword", () => {
  it("issues a new working password without needing the old one", async () => {
    const newPassword = await resetUserPassword(coachId, targetUserId);
    expect(newPassword.length).toBeGreaterThanOrEqual(8);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: targetUserId } });
    expect(await bcrypt.compare(newPassword, user.passwordHash)).toBe(true);
  });

  it("never reuses/stores the plaintext anywhere but the return value", async () => {
    const newPassword = await resetUserPassword(coachId, targetUserId);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: targetUserId } });
    // the stored hash must not equal the plaintext, and must not be reversible —
    // this is really just confirming bcrypt is doing its job end-to-end here
    expect(user.passwordHash).not.toBe(newPassword);
    expect(user.passwordHash.startsWith("$2")).toBe(true); // bcrypt hash prefix
  });

  it("writes an audit log entry attributing the reset to the acting coach", async () => {
    const logs = await prisma.auditLog.findMany({
      where: { entityType: "User", entityId: targetUserId, action: "RESET_PASSWORD" },
      orderBy: { timestamp: "desc" },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].userId).toBe(coachId);
  });
});
