"use client";

import { useMemo, useState } from "react";
import type { Prisma } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { formatDate } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

type VideoWithAnalysis = Prisma.StrokeLabVideoGetPayload<{
  include: { student: { select: { id: true; name: true } }; analysis: true };
}>;

const METRICS: { key: "strokeTempoHz" | "bodyRollDeg" | "breathingRatePerMin" | "recoverySymmetryPct"; label: string; unit: string; higherIsBetter: boolean }[] = [
  { key: "strokeTempoHz", label: "Stroke Tempo", unit: "Hz", higherIsBetter: true },
  { key: "bodyRollDeg", label: "Body Roll", unit: "°", higherIsBetter: false },
  { key: "breathingRatePerMin", label: "Breathing Rate", unit: "/min", higherIsBetter: false },
  { key: "recoverySymmetryPct", label: "Recovery Symmetry", unit: "%", higherIsBetter: true },
];

export function CompareClient({ videos }: { videos: VideoWithAnalysis[] }) {
  const [studentId, setStudentId] = useState<string>("");
  const [beforeId, setBeforeId] = useState<string>("");
  const [afterId, setAfterId] = useState<string>("");

  const students = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of videos) map.set(v.student.id, v.student.name);
    return Array.from(map.entries());
  }, [videos]);

  const studentVideos = useMemo(
    () => videos.filter((v) => v.studentId === studentId).sort((a, b) => a.uploadedAt.valueOf() - b.uploadedAt.valueOf()),
    [videos, studentId],
  );

  const before = studentVideos.find((v) => v.id === beforeId);
  const after = studentVideos.find((v) => v.id === afterId);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-wrap gap-3 py-4">
          <Select value={studentId} onValueChange={(v) => { setStudentId(v); setBeforeId(""); setAfterId(""); }}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Select student" /></SelectTrigger>
            <SelectContent>{students.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={beforeId} onValueChange={setBeforeId} disabled={!studentId}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Before video" /></SelectTrigger>
            <SelectContent>{studentVideos.map((v) => <SelectItem key={v.id} value={v.id}>{v.event} — {formatDate(v.uploadedAt)}</SelectItem>)}</SelectContent>
          </Select>
          <ArrowRight className="mt-2 size-4 text-muted-foreground" />
          <Select value={afterId} onValueChange={setAfterId} disabled={!studentId}>
            <SelectTrigger className="w-56"><SelectValue placeholder="After video" /></SelectTrigger>
            <SelectContent>{studentVideos.map((v) => <SelectItem key={v.id} value={v.id}>{v.event} — {formatDate(v.uploadedAt)}</SelectItem>)}</SelectContent>
          </Select>
        </CardContent>
      </Card>

      {before?.analysis && after?.analysis && (
        <Card>
          <CardHeader><CardTitle>Metric Deltas</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {METRICS.map((m) => {
              const b = before.analysis![m.key];
              const a = after.analysis![m.key];
              const improved = b != null && a != null ? (m.higherIsBetter ? a > b : a < b) : null;
              return (
                <div key={m.key} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                  <span className="text-muted-foreground">{m.label}</span>
                  <span className="flex items-center gap-2 font-medium">
                    {b != null ? b.toFixed(1) : "—"}{m.unit}
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                    <span className={improved == null ? "" : improved ? "text-emerald-600" : "text-red-600"}>
                      {a != null ? a.toFixed(1) : "—"}{m.unit}
                    </span>
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
      {(!before || !after) && studentId && (
        <p className="text-sm text-muted-foreground">Select a before and after video to compare.</p>
      )}
    </div>
  );
}
