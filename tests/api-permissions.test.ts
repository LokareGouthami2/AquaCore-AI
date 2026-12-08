import { describe, it, expect } from "vitest";

/**
 * Regression test for a real bug found while browser-testing: API route
 * handlers must use `requireCoachApi` (throws ForbiddenError -> caught,
 * mapped to a 403 JSON response), never `requireCoachSession` /
 * `requireRole` (calls Next's `redirect()`, which Route Handlers don't
 * interpret specially — it surfaced as an uncaught 500 instead of 403 when
 * a non-coach session hit a coach-only API route).
 *
 * This statically checks every route.ts under src/app/api never imports
 * the page-oriented session guards, so the mistake can't quietly come back.
 */
import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";

function findRouteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...findRouteFiles(full));
    } else if (entry === "route.ts") {
      out.push(full);
    }
  }
  return out;
}

describe("API routes use API-safe auth guards", () => {
  const apiDir = path.resolve(__dirname, "../src/app/api");
  const routeFiles = findRouteFiles(apiDir);

  it("found at least one route.ts to check", () => {
    expect(routeFiles.length).toBeGreaterThan(0);
  });

  it("never imports requireCoachSession/requireParentSession/requireStudentSession (redirect-based, page-only guards)", () => {
    const offenders: string[] = [];
    for (const file of routeFiles) {
      const content = readFileSync(file, "utf-8");
      if (/requireCoachSession|requireParentSession|requireStudentSession/.test(content)) {
        offenders.push(path.relative(apiDir, file));
      }
    }
    expect(offenders, `route files still using page-only session guards: ${offenders.join(", ")}`).toEqual([]);
  });
});
