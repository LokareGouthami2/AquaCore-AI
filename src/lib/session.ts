/**
 * Thin wrapper around auth() that returns a typed SessionUser (or null),
 * plus server-side guards pages/layouts can call before rendering anything
 * sensitive. These complement — not replace — the checks in lib/permissions.ts
 * that every API route/server action must also perform.
 */
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ForbiddenError, type SessionUser } from "@/lib/permissions";
import { getLinkedStudentIds } from "@/lib/queries/students";

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  return {
    id: session.user.id,
    role: session.user.role,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
    studentId: session.user.studentId ?? null,
  };
}

/** Redirects to /login if unauthenticated, or to their home if wrong role. */
export async function requireRole(role: SessionUser["role"]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect("/");
  return user;
}

export async function requireCoachSession(): Promise<SessionUser> {
  return requireRole("COACH_ADMIN");
}

/**
 * API-route-safe version of requireCoachSession. `redirect()` (used by
 * requireRole, for Server Components/Pages) throws a Next.js redirect
 * signal that Route Handlers don't interpret specially — it surfaces as an
 * uncaught 500 instead of a redirect, and callers' `catch (ForbiddenError)`
 * blocks never fire. Use this in every `src/app/api/**\/route.ts` handler
 * instead, so unauthorized/wrong-role requests correctly return 403.
 */
export async function requireCoachApi(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ForbiddenError("Authentication required.");
  if (user.role !== "COACH_ADMIN") throw new ForbiddenError("Coach/Admin access required.");
  return user;
}

export async function requireParentSession(): Promise<{ user: SessionUser; linkedStudentIds: string[] }> {
  const user = await requireRole("PARENT");
  const linkedStudentIds = await getLinkedStudentIds(user.id);
  return { user, linkedStudentIds };
}

export async function requireStudentSession(): Promise<SessionUser> {
  const user = await requireRole("STUDENT");
  if (!user.studentId) redirect("/login");
  return user;
}
