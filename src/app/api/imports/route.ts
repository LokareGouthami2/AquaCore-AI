import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { putFile } from "@/lib/storage";
import { parseWorkbookPreview } from "@/lib/excel-import/process";
import { ImportStatus } from "@prisma/client";

export const runtime = "nodejs";

/** Step 1: upload a file, store it, parse headers + preview rows, and create a PENDING ExcelImportBatch. */
export async function POST(request: Request) {
  if (process.env.PUBLIC_DEMO === "true") {
    return NextResponse.json({ error: "File uploads are disabled in the public demo. Use fictional sample records only." }, { status: 403 });
  }

  try {
    const user = await requireCoachApi();

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      return NextResponse.json({ error: "Only .xlsx and .xls files are supported." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { headers, totalRows, previewRows } = parseWorkbookPreview(buffer);
    const stored = await putFile("imports", buffer, file.name);

    const batch = await prisma.excelImportBatch.create({
      data: {
        filename: file.name,
        storageUrl: stored.url,
        uploadedByUserId: user.id,
        status: ImportStatus.PENDING,
        totalRecords: totalRows,
        columnMapping: {},
      },
    });

    return NextResponse.json({ batchId: batch.id, headers, totalRows, previewRows });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    console.error(err);
    return NextResponse.json({ error: "Failed to parse the uploaded file." }, { status: 500 });
  }
}

/** List recent import batches (Upload Data history). */
export async function GET() {
  try {
    await requireCoachApi();
    const batches = await prisma.excelImportBatch.findMany({
      orderBy: { uploadedAt: "desc" },
      take: 20,
      include: { uploadedBy: { select: { name: true } } },
    });
    return NextResponse.json({ batches });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Failed to list imports." }, { status: 500 });
  }
}
