/**
 * Central authorization matrix for AquaCore AI.
 *
 * This is the SINGLE source of truth for "who can do what". UI components
 * may also hide buttons based on role for a nicer experience, but every
 * mutating (and most reading) server action / API route MUST call one of
 * these guards before touching the database. Hiding a button is not
 * security — these functions are.
 *
 * See the permission matrix in the project spec for the feature-by-feature
 * breakdown this module implements.
 */

import type { Role } from "@prisma/client";

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export type SessionUser = {
  id: string;
  role: Role;
  email: string;
  name: string;
  studentId?: string | null; // set for STUDENT role sessions
};

/** Coach/Admin can do essentially everything that isn't explicitly scoped. */
export function isCoach(user: SessionUser | null | undefined): boolean {
  return user?.role === "COACH_ADMIN";
}

export function isParent(user: SessionUser | null | undefined): boolean {
  return user?.role === "PARENT";
}

export function isStudent(user: SessionUser | null | undefined): boolean {
  return user?.role === "STUDENT";
}

/** Throws ForbiddenError unless the session is a coach/admin. */
export function requireCoach(user: SessionUser | null | undefined): SessionUser {
  if (!user) throw new ForbiddenError("Authentication required.");
  if (!isCoach(user)) throw new ForbiddenError("Coach/Admin access required.");
  return user;
}

export function requireAuthenticated(user: SessionUser | null | undefined): SessionUser {
  if (!user) throw new ForbiddenError("Authentication required.");
  return user;
}

/**
 * Feature-level capability table. Keep this in sync with the spec's
 * permission matrix. Used both for server guards and to drive which UI
 * affordances render for the current role.
 */
export const PERMISSIONS = {
  EXCEL_IMPORT: ["COACH_ADMIN"],
  MANAGE_STUDENTS: ["COACH_ADMIN"],
  EDIT_IMPORTED_DATA: ["COACH_ADMIN"],
  VIEW_FULL_HISTORY: ["COACH_ADMIN"],
  DAILY_ENTRY_FULL: ["COACH_ADMIN"], // body measurements/timings/load/sleep, full control
  DAILY_ENTRY_OWN_CHILD: ["COACH_ADMIN", "PARENT"], // parent limited to their own child
  DAILY_ENTRY_READ: ["COACH_ADMIN", "PARENT", "STUDENT"],
  ATTENDANCE_EFFORT_OBSERVATIONS_WRITE: ["COACH_ADMIN"],
  ATTENDANCE_EFFORT_OBSERVATIONS_READ: ["COACH_ADMIN", "PARENT", "STUDENT"], // approved-only for non-coach
  COMPETITIONS_WRITE: ["COACH_ADMIN"],
  COMPETITIONS_READ: ["COACH_ADMIN", "PARENT", "STUDENT"], // approved-only for non-coach
  STROKELAB_WRITE: ["COACH_ADMIN"],
  STROKELAB_READ: ["COACH_ADMIN", "PARENT", "STUDENT"], // approved-only for non-coach
  AI_ASSISTANT: ["COACH_ADMIN"],
  MONTHLY_REPORT_WRITE: ["COACH_ADMIN"],
  MONTHLY_REPORT_READ_APPROVED: ["COACH_ADMIN", "PARENT", "STUDENT"],
  ACCOUNT_MANAGEMENT: ["COACH_ADMIN"],
  AUDIT_LOG: ["COACH_ADMIN"],
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export function can(user: SessionUser | null | undefined, permission: PermissionKey): boolean {
  if (!user) return false;
  return (PERMISSIONS[permission] as readonly string[]).includes(user.role);
}

export function requirePermission(
  user: SessionUser | null | undefined,
  permission: PermissionKey,
): SessionUser {
  if (!can(user, permission)) {
    throw new ForbiddenError(
      `Role ${user?.role ?? "ANONYMOUS"} is not permitted to perform "${permission}".`,
    );
  }
  return user as SessionUser;
}

/**
 * A parent may only act on/view students they are linked to. A student may
 * only act on/view their own record. Coaches may act on anyone.
 * `linkedStudentIds` is the caller-resolved list of student ids this parent
 * is linked to (via ParentStudentLink) — resolve it with a DB query before
 * calling this guard.
 */
export function requireStudentAccess(
  user: SessionUser,
  studentId: string,
  linkedStudentIds: string[] = [],
): void {
  if (isCoach(user)) return;
  if (isStudent(user) && user.studentId === studentId) return;
  if (isParent(user) && linkedStudentIds.includes(studentId)) return;
  throw new ForbiddenError("You do not have access to this student's data.");
}

/** Helper for API routes: converts a ForbiddenError into a NextResponse. */
export function forbiddenResponse(message?: string) {
  return new Response(JSON.stringify({ error: message ?? "Forbidden" }), {
    status: 403,
    headers: { "content-type": "application/json" },
  });
}
