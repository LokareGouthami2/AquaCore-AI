import { prisma } from "@/lib/prisma";
import { UploadWizard } from "./upload-wizard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const recentBatches = await prisma.excelImportBatch.findMany({
    orderBy: { uploadedAt: "desc" },
    take: 10,
    include: { uploadedBy: { select: { name: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Upload Data</h2>
        <p className="text-sm text-muted-foreground">Import event timings and physical/lifestyle data from an Excel training log.</p>
      </div>

      <UploadWizard />

      <Card>
        <CardHeader>
          <CardTitle>Import History</CardTitle>
          <CardDescription>Every batch ever uploaded — nothing here is ever re-imported silently.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Results</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentBatches.length === 0 && (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No imports yet.</TableCell></TableRow>
              )}
              {recentBatches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.filename}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(b.uploadedAt)}</TableCell>
                  <TableCell className="text-muted-foreground">{b.uploadedBy.name}</TableCell>
                  <TableCell>
                    <Badge variant={b.status === "DONE" ? "good" : b.status === "FAILED" ? "alert" : "outline"}>{b.status}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {b.status === "DONE" ? `${b.successCount}/${b.totalRecords} imported${b.errorCount ? `, ${b.errorCount} errors` : ""}` : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
