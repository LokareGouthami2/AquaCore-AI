import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { getFile, keyFromUrl } from "@/lib/storage";
import { parseTimingToSeconds, parseDate, parseNumber } from "@/lib/excel-import/timing";
import { RecordSource, ImportStatus, Gender, type Student } from "@prisma/client";

export interface RowError {
  row: number; // 1-indexed, matching the spreadsheet row (header = row 1)
  error: string;
  rawData: Record<string, unknown>;
}

export interface ProcessResult {
  totalRecords: number;
  successCount: number;
  errorCount: number;
  errorLog: RowError[];
  studentsCreated: number;
  studentsUpdated: number;
}

/**
 * Parses a workbook buffer and returns headers + preview rows. Used by the
 * "Upload File" and "Map Columns" wizard steps — fast enough to run inline
 * in a request (it's just reading headers, not writing anything).
 */
export function parseWorkbookPreview(buffer: Buffer, previewRows = 8) {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : (XLSX.utils.sheet_to_json(sheet, { header: 1 })[0] as string[] ?? []);
  return {
    headers,
    totalRows: rows.length,
    previewRows: rows.slice(0, previewRows),
  };
}

// Placeholder values real-world coaching sheets use for "not filled in yet" —
// never worth putting into mainStrokes/mainEvents/notes.
const JUNK_VALUES = new Set(["", "unknown", "n/a", "na", "-", "none", "tbd"]);
function cleanToken(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  return s && !JUNK_VALUES.has(s.toLowerCase()) ? s : null;
}

function parseGender(raw: unknown): Gender | null {
  const s = cleanToken(raw)?.toLowerCase();
  if (!s) return null;
  if (s.startsWith("m")) return Gender.MALE;
  if (s.startsWith("f")) return Gender.FEMALE;
  return Gender.OTHER;
}

/** "S002" -> 2. Non-matching codes are ignored (never collide with the auto-sequence). */
function codeNumber(code: string): number | null {
  const m = /^S(\d+)$/i.exec(code.trim());
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Applies a saved column mapping to every row in the workbook, validating as
 * it goes. Each row can do up to three things, independently:
 *  1. Match an existing student (by Student ID, or by Name), or create a new
 *     one if your sheet has enough to go on (just a Name is enough — a
 *     Student ID is generated automatically, e.g. S051).
 *  2. Update that student's roster profile (batch, strokes, DOB, ...) from
 *     whatever roster columns are mapped — safe to re-upload monthly as
 *     things change.
 *  3. Write a new dated EventTiming / PhysicalRecord entry, if the row has
 *     an event+timing or any physical measurement. History is additive —
 *     re-uploading never overwrites a past entry, it only ever adds one.
 */
export async function processExcelImportBatch(batchId: string): Promise<ProcessResult> {
  const batch = await prisma.excelImportBatch.findUniqueOrThrow({ where: { id: batchId } });
  await prisma.excelImportBatch.update({ where: { id: batchId }, data: { status: ImportStatus.PROCESSING } });

  const mapping = batch.columnMapping as Record<string, string>;
  const buffer = await getFile(keyFromUrl(batch.storageUrl));
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const existingStudents = await prisma.student.findMany();
  const byCode = new Map(existingStudents.map((s) => [s.studentCode.toUpperCase(), s]));
  const byName = new Map(existingStudents.map((s) => [s.name.trim().toLowerCase(), s]));
  let nextCodeNumber = 1 + Math.max(0, ...existingStudents.map((s) => codeNumber(s.studentCode) ?? 0));

  const errors: RowError[] = [];
  let successCount = 0;
  let studentsCreated = 0;
  let studentsUpdated = 0;
  const seenRowKeys = new Set<string>();

  // reverse-map: aquacoreField -> excel header
  const headerFor: Record<string, string | undefined> = {};
  for (const [header, field] of Object.entries(mapping)) {
    headerFor[field] = header;
  }
  const get = (row: Record<string, unknown>, field: string) => (headerFor[field] ? row[headerFor[field]!] : undefined);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // account for header row
    try {
      // --- 1. resolve or create the student -----------------------------
      const rawCode = cleanToken(get(row, "studentCode"))?.toUpperCase();
      const rawName = cleanToken(get(row, "studentName"));
      if (!rawCode && !rawName) throw new Error("Missing required field: Student ID or Student Name");

      let student: Student | undefined = (rawCode && byCode.get(rawCode)) || (rawName && byName.get(rawName.toLowerCase())) || undefined;

      const dobFromColumn = parseDate(get(row, "dob"));
      const age = parseNumber(get(row, "age"));
      const dob = dobFromColumn ?? (age != null ? new Date(Date.UTC(new Date().getUTCFullYear() - age, 0, 1)) : undefined);
      const gender = parseGender(get(row, "gender")) ?? undefined;
      const batchName = cleanToken(get(row, "batch")) ?? undefined;
      const strokes = [cleanToken(get(row, "primaryStroke")), cleanToken(get(row, "secondaryStroke"))].filter((v): v is string => !!v);
      const events = cleanToken(get(row, "eventFocus"));
      const noteText = cleanToken(get(row, "notes"));

      if (!student) {
        if (!rawName) throw new Error(`Unknown studentCode (Student ID) '${rawCode}' — add a Student Name column so a new student can be created`);
        const studentCode = rawCode ?? `S${String(nextCodeNumber++).padStart(3, "0")}`;
        student = await prisma.student.create({
          data: {
            studentCode,
            name: rawName,
            dob,
            gender,
            batch: batchName,
            mainStrokes: strokes,
            mainEvents: events ? [events] : [],
            notes: noteText,
            active: true,
          },
        });
        byCode.set(studentCode.toUpperCase(), student);
        byName.set(rawName.toLowerCase(), student);
        studentsCreated++;
      } else {
        // Light profile update — only touches fields this sheet actually
        // supplied, so a history-only upload never blanks out the roster.
        const update: Record<string, unknown> = {};
        if (dob) update.dob = dob;
        if (gender) update.gender = gender;
        if (batchName) update.batch = batchName;
        if (strokes.length) update.mainStrokes = strokes;
        if (events) update.mainEvents = [events];
        if (noteText) update.notes = student.notes ? `${student.notes}\n${noteText}` : noteText;
        if (Object.keys(update).length > 0) {
          student = await prisma.student.update({ where: { id: student.id }, data: update });
          byCode.set(student.studentCode.toUpperCase(), student);
          byName.set(student.name.trim().toLowerCase(), student);
          studentsUpdated++;
        }
      }

      // --- 2. optional dated history (timing / physical snapshot) -------
      const rawDate = get(row, "date");
      const parsedDate = parseDate(rawDate);
      if (rawDate && !parsedDate) throw new Error(`Date could not be parsed: '${rawDate}'`);
      const date = parsedDate ?? new Date();

      const event = cleanToken(get(row, "event")) ?? "";
      const rawTiming = get(row, "timing");
      const timingSeconds = parseTimingToSeconds(rawTiming);
      if (headerFor.timing && rawTiming !== "" && rawTiming != null && timingSeconds == null) {
        throw new Error(`Timing could not be parsed: '${rawTiming}'`);
      }

      if (headerFor.date && !parsedDate && (event || timingSeconds != null || ["height", "weight", "physicalLoad", "mentalLoad", "sleepHours"].some(field => parseNumber(get(row, field)) != null))) {
        throw new Error("Date is required for a dated history record.");
      }

      if (event || timingSeconds != null) {
        const dedupeKey = `${student.studentCode}::${event}::${date!.toISOString().slice(0, 10)}::${timingSeconds ?? ""}`;
        if (seenRowKeys.has(dedupeKey)) throw new Error("Duplicate row for same student/event/date");
        seenRowKeys.add(dedupeKey);
      }

      if (event && timingSeconds != null) {
        await prisma.eventTiming.create({
          data: {
            studentId: student.id,
            event,
            timingSeconds,
            date: date!,
            source: RecordSource.COACH_UPLOAD,
            meetName: cleanToken(get(row, "meetName")),
            authorUserId: batch.uploadedByUserId,
            importBatchId: batch.id,
          },
        });
      }

      const height = parseNumber(get(row, "height"));
      const weight = parseNumber(get(row, "weight"));
      const physicalLoad = parseNumber(get(row, "physicalLoad"));
      const mentalLoad = parseNumber(get(row, "mentalLoad"));
      const sleepHours = parseNumber(get(row, "sleepHours"));

      if ([height, weight, physicalLoad, mentalLoad, sleepHours].some((v) => v != null)) {
        await prisma.physicalRecord.create({
          data: {
            studentId: student.id,
            date: date!,
            height: height ?? undefined,
            weight: weight ?? undefined,
            physicalLoad: physicalLoad ?? undefined,
            mentalLoad: mentalLoad ?? undefined,
            sleepHours: sleepHours ?? undefined,
            source: RecordSource.COACH_UPLOAD,
            authorUserId: batch.uploadedByUserId,
            importBatchId: batch.id,
          },
        });
      }

      successCount++;
    } catch (err) {
      errors.push({ row: rowNum, error: err instanceof Error ? err.message : String(err), rawData: row });
    }
  }

  const result: ProcessResult = {
    totalRecords: rows.length,
    successCount,
    errorCount: errors.length,
    errorLog: errors,
    studentsCreated,
    studentsUpdated,
  };

  await prisma.excelImportBatch.update({
    where: { id: batchId },
    data: {
      status: ImportStatus.DONE,
      totalRecords: result.totalRecords,
      successCount: result.successCount,
      errorCount: result.errorCount,
      errorLog: result.errorLog as never,
      processedAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: batch.uploadedByUserId,
      action: "IMPORT",
      entityType: "ExcelImportBatch",
      entityId: batch.id,
      diff: {
        totalRecords: result.totalRecords,
        successCount: result.successCount,
        errorCount: result.errorCount,
        studentsCreated: result.studentsCreated,
        studentsUpdated: result.studentsUpdated,
      },
    },
  });

  return result;
}
