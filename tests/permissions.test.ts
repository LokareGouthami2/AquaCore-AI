import { describe, it, expect } from "vitest";
import {
  can,
  requirePermission,
  requireCoach,
  requireStudentAccess,
  ForbiddenError,
  type SessionUser,
} from "@/lib/permissions";

const coach: SessionUser = { id: "u_coach", role: "COACH_ADMIN", email: "coach@x.com", name: "Coach" };
const parent: SessionUser = { id: "u_parent", role: "PARENT", email: "parent@x.com", name: "Parent" };
const student: SessionUser = { id: "u_student", role: "STUDENT", email: "student@x.com", name: "Student", studentId: "s_1" };

describe("permission matrix", () => {
  it("allows COACH_ADMIN on coach-only permissions (e.g. Excel import)", () => {
    expect(can(coach, "EXCEL_IMPORT")).toBe(true);
  });

  it("denies PARENT on coach-only permissions — must behave as a 403", () => {
    expect(can(parent, "EXCEL_IMPORT")).toBe(false);
    expect(() => requirePermission(parent, "EXCEL_IMPORT")).toThrow(ForbiddenError);
    try {
      requirePermission(parent, "EXCEL_IMPORT");
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenError);
      expect((err as ForbiddenError).status).toBe(403);
    }
  });

  it("denies STUDENT on coach-only permissions", () => {
    expect(can(student, "MANAGE_STUDENTS")).toBe(false);
    expect(() => requirePermission(student, "MANAGE_STUDENTS")).toThrow(ForbiddenError);
  });

  it("allows PARENT to submit their own child's daily entries, but not full/coach-only entry", () => {
    expect(can(parent, "DAILY_ENTRY_OWN_CHILD")).toBe(true);
    expect(can(parent, "DAILY_ENTRY_FULL")).toBe(false);
  });

  it("allows everyone read access to approved monthly reports", () => {
    expect(can(coach, "MONTHLY_REPORT_READ_APPROVED")).toBe(true);
    expect(can(parent, "MONTHLY_REPORT_READ_APPROVED")).toBe(true);
    expect(can(student, "MONTHLY_REPORT_READ_APPROVED")).toBe(true);
  });

  it("denies unauthenticated (null) sessions everywhere", () => {
    expect(can(null, "EXCEL_IMPORT")).toBe(false);
    expect(() => requireCoach(null)).toThrow(ForbiddenError);
  });

  it("requireCoach rejects non-coach roles", () => {
    expect(() => requireCoach(parent)).toThrow(ForbiddenError);
    expect(() => requireCoach(student)).toThrow(ForbiddenError);
    expect(requireCoach(coach)).toBe(coach);
  });

  it("requireStudentAccess: coach can access any student", () => {
    expect(() => requireStudentAccess(coach, "any-student-id", [])).not.toThrow();
  });

  it("requireStudentAccess: parent can only access their linked students", () => {
    expect(() => requireStudentAccess(parent, "s_1", ["s_1", "s_2"])).not.toThrow();
    expect(() => requireStudentAccess(parent, "s_999", ["s_1", "s_2"])).toThrow(ForbiddenError);
  });

  it("requireStudentAccess: student can only access their own record", () => {
    expect(() => requireStudentAccess(student, "s_1", [])).not.toThrow();
    expect(() => requireStudentAccess(student, "s_2", [])).toThrow(ForbiddenError);
  });
});
