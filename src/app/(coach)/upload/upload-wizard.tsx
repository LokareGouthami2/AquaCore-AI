"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { AQUACORE_FIELDS, IGNORE_FIELD } from "@/lib/excel-import/fields";
import { UploadCloud, CheckCircle2, XCircle, Loader2, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";

type Step = "upload" | "map" | "preview" | "importing" | "success";

interface ParsedUpload {
  batchId: string;
  headers: string[];
  totalRows: number;
  previewRows: Record<string, unknown>[];
}

interface BatchStatus {
  status: "PENDING" | "PROCESSING" | "DONE" | "FAILED";
  totalRecords: number;
  successCount: number;
  errorCount: number;
  studentsCreated?: number;
  studentsUpdated?: number;
}

const STEPS: { key: Step; label: string }[] = [
  { key: "upload", label: "Upload File" },
  { key: "map", label: "Map Columns" },
  { key: "preview", label: "Preview Data" },
  { key: "importing", label: "Import" },
  { key: "success", label: "Success" },
];

export function UploadWizard() {
  const [step, setStep] = useState<Step>("upload");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedUpload | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<BatchStatus | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const handleFile = useCallback(async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/imports", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      setParsed(data);

      // best-effort auto-map by fuzzy header match
      const autoMap: Record<string, string> = {};
      for (const header of data.headers as string[]) {
        const norm = header.toLowerCase().replace(/[^a-z]/g, "");
        const match = AQUACORE_FIELDS.find((f) => norm.includes(f.key.toLowerCase()) || f.label.toLowerCase().replace(/[^a-z]/g, "").includes(norm));
        if (match) autoMap[header] = match.key;
      }
      setMapping(autoMap);
      setStep("map");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }, []);

  async function runImport() {
    if (!parsed) return;
    setStep("importing");
    setError(null);
    try {
      const res = await fetch(`/api/imports/${parsed.batchId}/run`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ columnMapping: mapping }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed to start.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed to start.");
      setStep("preview");
    }
  }

  // poll batch status while importing
  useEffect(() => {
    if (step !== "importing" || !parsed) return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/imports/${parsed.batchId}`);
      const data = await res.json();
      if (data.batch) {
        setStatus(data.batch);
        if (data.batch.status === "DONE" || data.batch.status === "FAILED") {
          clearInterval(interval);
          setStep("success");
        }
      }
    }, 1200);
    return () => clearInterval(interval);
  }, [step, parsed]);

  const requiredMapped = Object.values(mapping).includes("studentCode") || Object.values(mapping).includes("studentName");

  return (
    <Card>
      <CardContent className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex flex-1 items-center gap-2">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                  i < stepIndex ? "bg-primary text-primary-foreground" :
                  i === stepIndex ? "bg-navy text-navy-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {i < stepIndex ? <CheckCircle2 className="size-4" /> : i + 1}
              </div>
              <span className={cn("hidden text-xs sm:block", i === stepIndex ? "font-medium" : "text-muted-foreground")}>{s.label}</span>
              {i < STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
            </div>
          ))}
        </div>

        {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        {step === "upload" && (
          <div
            className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border p-12 text-center"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
          >
            {uploading ? <Loader2 className="size-8 animate-spin text-primary" /> : <UploadCloud className="size-8 text-muted-foreground" />}
            <p className="text-sm text-muted-foreground">Drag & drop an .xlsx or .xls file, or</p>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              Browse files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
        )}

        {step === "map" && parsed && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">Map each Excel column to an AquaCore field. Columns left as &quot;Ignore&quot; won&apos;t be imported.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {parsed.headers.map((header) => (
                <div key={header} className="flex items-center gap-3">
                  <div className="flex-1 truncate rounded-md border border-input bg-muted px-3 py-2 text-sm">{header}</div>
                  <Select value={mapping[header] ?? IGNORE_FIELD} onValueChange={(v) => setMapping((m) => ({ ...m, [header]: v }))}>
                    <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={IGNORE_FIELD}>Ignore</SelectItem>
                      {AQUACORE_FIELDS.map((f) => (
                        <SelectItem key={f.key} value={f.key}>{f.label}{f.required ? " *" : ""}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            {!requiredMapped && <p className="text-xs text-amber-700">Map Student ID or Student Name (or both) to continue — that&apos;s how rows get matched to a student.</p>}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("upload")}>Back</Button>
              <Button disabled={!requiredMapped} onClick={() => setStep("preview")}>Continue</Button>
            </div>
          </div>
        )}

        {step === "preview" && parsed && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Previewing {parsed.previewRows.length} of {parsed.totalRows} rows with your mapping applied. Full validation happens during import.
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {Object.entries(mapping).filter(([, v]) => v !== IGNORE_FIELD).map(([header, field]) => (
                      <TableHead key={header}>{AQUACORE_FIELDS.find((f) => f.key === field)?.label ?? field}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsed.previewRows.map((row, i) => (
                    <TableRow key={i}>
                      {Object.entries(mapping).filter(([, v]) => v !== IGNORE_FIELD).map(([header]) => (
                        <TableCell key={header}>{String(row[header] ?? "")}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("map")}>Back</Button>
              <Button onClick={runImport}>Import {parsed.totalRows} rows</Button>
            </div>
          </div>
        )}

        {step === "importing" && (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Importing in the background — this may take a moment for large files…</p>
          </div>
        )}

        {step === "success" && parsed && (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            {status?.status === "FAILED" ? (
              <XCircle className="size-10 text-destructive" />
            ) : (
              <CheckCircle2 className="size-10 text-emerald-600" />
            )}
            <div>
              <p className="text-base font-medium">
                {status?.status === "FAILED" ? "Import failed" : "Import complete"}
              </p>
              {status && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {status.successCount} of {status.totalRecords} rows imported successfully
                  {status.errorCount > 0 && `, ${status.errorCount} rows had errors`}.
                  {!!status.studentsCreated && ` ${status.studentsCreated} new student${status.studentsCreated === 1 ? "" : "s"} created.`}
                  {!!status.studentsUpdated && ` ${status.studentsUpdated} existing student${status.studentsUpdated === 1 ? "" : "s"} updated.`}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {status && status.errorCount > 0 && (
                <Button variant="outline" asChild>
                  <a href={`/api/imports/${parsed.batchId}/error-log`} download>Download error log</a>
                </Button>
              )}
              <Button
                onClick={() => {
                  setStep("upload");
                  setParsed(null);
                  setMapping({});
                  setStatus(null);
                }}
              >
                <FileSpreadsheet className="size-4" />
                Import another file
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
