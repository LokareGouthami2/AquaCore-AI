import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import type { RowError } from "@/lib/excel-import/process";

export const runtime = "nodejs";

export async function GET(_request: Request, segmentData: { params: Promise<{ batchId: string }> }) {
  try {
    await requireCoachApi();
    const { batchId } = await segmentData.params;
    const batch = await prisma.excelImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const errors = (batch.errorLog as unknown as RowError[]) ?? [];
    const header = "row,error,rawData";
    const lines = errors.map(
      (e) => `${e.row},"${e.error.replace(/"/g, '""')}","${JSON.stringify(e.rawData).replace(/"/g, '""')}"`,
    );
    const csv = [header, ...lines].join("\n");

    return new Response(csv, {
      headers: {
        "content-type": "text/csv",
        "content-disposition": `attachment; filename="import-errors-${batchId}.csv"`,
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Failed to generate error log." }, { status: 500 });
  }
}
