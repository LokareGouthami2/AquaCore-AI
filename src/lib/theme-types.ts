/**
 * Pure constants/types for the theme system — no `next/headers` import here.
 * Client Components (like the theme switcher) need THEMES/Theme but must
 * never pull in server-only code; bundlers treat an entire module as one
 * unit, so importing anything from a module that itself imports
 * `next/headers` drags that server-only code into the client bundle and
 * fails the build. Server-only code (getTheme(), which does use
 * next/headers) lives in lib/theme.ts instead, importing these from here.
 */
export const THEME_COOKIE = "aquacore-theme";
export const THEMES = ["light", "dark", "blue"] as const;
export type Theme = (typeof THEMES)[number];
