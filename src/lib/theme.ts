/**
 * Server-only theme reader. Stored as a cookie (not a DB column) since it's
 * a per-browser display preference, not athlete data — this also means it
 * works even when the database is briefly unreachable. Read server-side in
 * the root layout so the correct theme is stamped on `<html>` before first
 * paint (no flash-of-wrong-theme).
 *
 * Import THEME_COOKIE/THEMES/Theme from lib/theme-types instead if you're
 * in a Client Component — this file's `next/headers` import is not
 * bundle-safe for the client.
 */
import { cookies } from "next/headers";
import { THEME_COOKIE, THEMES, type Theme } from "@/lib/theme-types";

export async function getTheme(): Promise<Theme> {
  const store = await cookies();
  const value = store.get(THEME_COOKIE)?.value;
  return (THEMES as readonly string[]).includes(value ?? "") ? (value as Theme) : "light";
}
