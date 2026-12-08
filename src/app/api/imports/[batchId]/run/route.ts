import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { excelImportQueue } from "@/lib/excel-import/queue";

export const runtime = "nodejs";
// Processing every row runs in the background via excelImportQueue's
// after() call, within this same function invocation.
export const maxDuration = 300;

/** Step 2->4: save the column mapping and enqueue background processing. */
export async function POST(request: Request, segmentData: { params: Promise<{ batchId: string }> }) {
  try {
    await requireCoachApi();
    const { batchId } = await segmentData.params;
    const body = await request.json();
    const columnMapping = body.columnMapping as Record<string, string>;

    if (!columnMapping || typeof columnMapping !== "object") {
      return NextResponse.json({ error: "columnMapping is required." }, { status: 400 });
    }
    const mappedFields = Object.values(columnMapping);
    if (!mappedFields.includes("studentCode") && !mappedFields.includes("studentName")) {
      return NextResponse.json({ error: "Map at least one of Student ID or Student Name so rows can be matched to a student." }, { status: 400 });
    }

    await prisma.excelImportBatch.update({ where: { id: batchId }, data: { columnMapping } });
    await excelImportQueue.enqueue({ batchId });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    console.error(err);
    return NextResponse.json({ error: "Failed to start import." }, { status: 500 });
  }
}
