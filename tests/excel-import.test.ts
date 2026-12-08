import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { putFile } from "@/lib/storage";
import { processExcelImportBatch } from "@/lib/excel-import/process";
import { ImportStatus, Role } from "@prisma/client";

/**
 * Builds a sample .xlsx with a mix of valid and intentionally-invalid rows
 * and runs it through the real import pipeline against the dev database,
 * then asserts the valid rows landed as new EventTiming/PhysicalRecord rows
 * and the invalid ones were reported with a reason — never silently dropped.
 */
describe("Excel import pipeline", () => {
  let coachId: string;
  let studentId: string;
  let batchId: string;
  const studentCode = `TEST-${Date.now()}`;

  beforeAll(async () => {
    const coach = await prisma.user.create({
      data: { role: Role.COACH_ADMIN, email: `test-coach-${Date.now()}@aquacore.ai`, passwordHash: "x", name: "Test Coach" },
    });
    coachId = coach.id;

    const student = await prisma.student.create({
      data: { studentCode, name: "Test Import Student", mainStrokes: [], mainEvents: [] },
    });
    studentId = student.id;

    const rows = [
      // valid: real student, parseable date + timing
      { "Student ID": studentCode, Date: "2026-06-01", Event: "100m Freestyle", Timing: "1:08.40" },
      // valid: same student, plain-seconds timing
      { "Student ID": studentCode, Date: "2026-06-08", Event: "100m Freestyle", Timing: "67.90" },
      // INVALID: unknown student code
      { "Student ID": "NOT-A-REAL-STUDENT", Date: "2026-06-01", Event: "100m Freestyle", Timing: "70.00" },
      // INVALID: unparseable timing
      { "Student ID": studentCode, Date: "2026-06-15", Event: "100m Freestyle", Timing: "DNF" },
      // INVALID: missing date
      { "Student ID": studentCode, Date: "", Event: "100m Freestyle", Timing: "66.50" },
    ];

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;

    const stored = await putFile("imports", buffer, "test-import.xlsx");

    const batch = await prisma.excelImportBatch.create({
      data: {
        filename: "test-import.xlsx",
        storageUrl: stored.url,
        uploadedByUserId: coachId,
        status: ImportStatus.PENDING,
        totalRecords: rows.length,
        columnMapping: { "Student ID": "studentCode", Date: "date", Event: "event", Timing: "timing" },
      },
    });
    batchId = batch.id;
  });

  afterAll(async () => {
    await prisma.eventTiming.deleteMany({ where: { studentId } });
    await prisma.excelImportBatch.delete({ where: { id: batchId } });
    await prisma.student.delete({ where: { id: studentId } });
    await prisma.user.delete({ where: { id: coachId } });
  });

  it("imports valid rows and reports invalid ones without dropping them silently", async () => {
    const result = await processExcelImportBatch(batchId);

    expect(result.totalRecords).toBe(5);
    expect(result.successCount).toBe(2);
    expect(result.errorCount).toBe(3);

    const reasons = result.errorLog.map((e) => e.error);
    expect(reasons.some((r) => r.includes("Unknown studentCode"))).toBe(true);
    expect(reasons.some((r) => r.includes("Timing could not be parsed"))).toBe(true);
    expect(reasons.some((r) => r.includes("Date"))).toBe(true);
  });

  it("writes the valid rows as real, additive EventTiming history", async () => {
    const timings = await prisma.eventTiming.findMany({ where: { studentId }, orderBy: { date: "asc" } });
    expect(timings).toHaveLength(2);
    expect(timings[0].timingSeconds).toBeCloseTo(68.4, 1);
    expect(timings[1].timingSeconds).toBeCloseTo(67.9, 1);
    expect(timings.every((t) => t.source === "COACH_UPLOAD")).toBe(true);
  });

  it("marks the batch DONE with matching counts", async () => {
    const batch = await prisma.excelImportBatch.findUniqueOrThrow({ where: { id: batchId } });
    expect(batch.status).toBe("DONE");
    expect(batch.successCount).toBe(2);
    expect(batch.errorCount).toBe(3);
  });
});
