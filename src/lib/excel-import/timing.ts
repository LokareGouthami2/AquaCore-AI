/** Parses "1:08.40" (mm:ss.hh), "68.40" (plain seconds), or Excel's own time-fraction
 * numbers into a canonical seconds value. Returns null if unparseable. */
export function parseTimingToSeconds(raw: unknown): number | null {
  if (raw == null || raw === "") return null;

  if (typeof raw === "number") {
    // Excel sometimes stores a time-of-day cell as a day fraction (0-1).
    // Treat plausible race times (a few seconds to ~30 min) as already-seconds;
    // otherwise assume it's a day-fraction and convert.
    if (raw > 0 && raw < 1) return Math.round(raw * 86400 * 100) / 100;
    return Math.round(raw * 100) / 100;
  }

  const str = String(raw).trim();
  if (!str) return null;

  // mm:ss.hh or hh:mm:ss.hh
  const parts = str.split(":");
  if (parts.length === 2 || parts.length === 3) {
    const nums = parts.map((p) => Number(p));
    if (nums.some((n) => Number.isNaN(n))) return null;
    let seconds = 0;
    for (const n of nums) seconds = seconds * 60 + n;
    return Math.round(seconds * 100) / 100;
  }

  const asNumber = Number(str);
  if (!Number.isNaN(asNumber)) return Math.round(asNumber * 100) / 100;

  return null;
}

export function parseDate(raw: unknown): Date | null {
  if (raw == null || raw === "") return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw === "number") {
    // Excel serial date (days since 1899-12-30)
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(epoch.getTime() + raw * 86400000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(String(raw));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseNumber(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isNaN(n) ? null : n;
}
