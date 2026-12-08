import { describe, it, expect } from "vitest";
import { execSync } from "child_process";
import { Role, SwimmingLevel, RecordSource, AlertSeverity } from "@prisma/client";

describe("Prisma schema", () => {
  it("is syntactically valid and internally consistent", () => {
    // `prisma validate` checks the schema file parses, every relation has a
    // matching back-reference, enums/types resolve, etc. — it does NOT
    // require a live database connection.
    expect(() => {
      execSync("npx prisma validate", { cwd: process.cwd(), stdio: "pipe" });
    }).not.toThrow();
  });

  // Regenerating the client here (rather than just validating) would fight
  // over the query-engine binary with a `next dev` process that already has
  // it loaded — instead we assert the already-generated client matches the
  // schema's shape, which is what actually matters for the app to run.
  it("generated client exposes the expected enums and roles", () => {
    expect(Role.COACH_ADMIN).toBe("COACH_ADMIN");
    expect(Role.PARENT).toBe("PARENT");
    expect(Role.STUDENT).toBe("STUDENT");
    expect(Object.values(SwimmingLevel)).toEqual(
      expect.arrayContaining(["BEGINNER", "INTERMEDIATE", "ADVANCED", "COMPETITIVE", "ELITE"]),
    );
    expect(Object.values(RecordSource)).toEqual(
      expect.arrayContaining(["COACH_UPLOAD", "PARENT_ENTRY", "MANUAL_COACH_ENTRY"]),
    );
    expect(Object.values(AlertSeverity)).toEqual(expect.arrayContaining(["GOOD", "NEEDS_ATTENTION", "ALERT"]));
  });
});
