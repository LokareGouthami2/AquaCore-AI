import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Next.js 16 renamed the `middleware` convention to `proxy` (nodejs runtime
// only, no edge). This still only gates "are you logged in at all" —
// fine-grained role checks (coach-only pages, parent-owns-student, etc.)
// happen server-side in each route/action via lib/permissions.ts.
//
// A named function export (not a destructured const) is required here —
// Next.js's proxy/middleware detection does static analysis on the export
// shape and doesn't resolve destructured object exports.
const { auth } = NextAuth(authConfig);

export function proxy(...args: Parameters<typeof auth>) {
  return auth(...args);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads).*)"],
};
