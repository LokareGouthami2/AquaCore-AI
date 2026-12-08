import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Poll batch status for the wizard's "Import" / "Success" steps. */
export async function GET(_request: Request, segmentData: { params: Promise<{ batchId: string }> }) {
  try {
    await requireCoachApi();
    const { batchId } = await segmentData.params;
    const batch = await prisma.excelImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // studentsCreated/studentsUpdated aren't columns on ExcelImportBatch —
    // processExcelImportBatch records them on the audit log entry it writes
    // alongside marking the batch DONE, so pull them from there.
    const auditEntry = await prisma.auditLog.findFirst({
      where: { entityType: "ExcelImportBatch", entityId: batchId, action: "IMPORT" },
      orderBy: { timestamp: "desc" },
    });
    const diff = auditEntry?.diff as { studentsCreated?: number; studentsUpdated?: number } | null;

    return NextResponse.json({
      batch: { ...batch, studentsCreated: diff?.studentsCreated, studentsUpdated: diff?.studentsUpdated },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Failed to fetch import status." }, { status: 500 });
  }
}
