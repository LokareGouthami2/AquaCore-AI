"use server";

import { cookies } from "next/headers";
import { THEME_COOKIE, THEMES, type Theme } from "@/lib/theme-types";

export async function setThemeAction(theme: Theme) {
  if (!THEMES.includes(theme)) return;
  const store = await cookies();
  store.set(THEME_COOKIE, theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
    sameSite: "lax",
  });
}
