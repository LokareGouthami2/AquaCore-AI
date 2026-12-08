import { createQueue } from "@/lib/queue";
import { processExcelImportBatch } from "@/lib/excel-import/process";
import { prisma } from "@/lib/prisma";
import { ImportStatus } from "@prisma/client";

export const excelImportQueue = createQueue<{ batchId: string }>("excel-import", async ({ batchId }) => {
  try {
    await processExcelImportBatch(batchId);
  } catch (err) {
    console.error(`Excel import batch ${batchId} failed:`, err);
    await prisma.excelImportBatch.update({
      where: { id: batchId },
      data: { status: ImportStatus.FAILED },
    });
  }
});
