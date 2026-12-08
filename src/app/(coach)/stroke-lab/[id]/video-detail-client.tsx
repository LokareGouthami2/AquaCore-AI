"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { SkeletonOverlay, type LandmarkFrame } from "@/components/stroke-lab/skeleton-overlay";
import { FaultForm } from "./fault-form";
import { ArrowLeft, Loader2, AlertTriangle } from "lucide-react";

type VideoWithAnalysis = Prisma.StrokeLabVideoGetPayload<{
  include: {
    student: { select: { id: true; name: true; studentCode: true } };
    analysis: { include: { faults: true } };
  };
}>;

const SEVERITY_VARIANT = { MINOR: "outline", MODERATE: "warn", MAJOR: "alert" } as const;

export function VideoDetailClient({ video: initialVideo }: { video: VideoWithAnalysis }) {
  const [video, setVideo] = useState(initialVideo);
  const [landmarks, setLandmarks] = useState<LandmarkFrame[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  // poll while pending/processing
  useEffect(() => {
    if (video.processingStatus !== "PENDING" && video.processingStatus !== "PROCESSING") return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/stroke-lab/videos/${video.id}`);
      const data = await res.json();
      if (data.video) setVideo(data.video);
    }, 2000);
    return () => clearInterval(interval);
  }, [video.processingStatus, video.id]);

  useEffect(() => {
    if (video.analysis?.landmarkDataUrl) {
      fetch(video.analysis.landmarkDataUrl)
        .then((r) => r.json())
        .then(setLandmarks)
        .catch(() => setLandmarks([]));
    }
  }, [video.analysis?.landmarkDataUrl]);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/stroke-lab" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" />Back to StrokeLab
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{video.student.name} — {video.event}</h2>
          <p className="text-sm text-muted-foreground">Uploaded {formatDate(video.uploadedAt)} · {video.student.studentCode}</p>
        </div>
        <Badge variant={video.processingStatus === "DONE" ? "good" : video.processingStatus === "FAILED" ? "alert" : "outline"}>
          {video.processingStatus}
        </Badge>
      </div>

      {(video.processingStatus === "PENDING" || video.processingStatus === "PROCESSING") && (
        <Card><CardContent className="flex items-center gap-3 py-8 justify-center text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          Running MediaPipe Pose analysis in the background…
        </CardContent></Card>
      )}

      {video.processingStatus === "FAILED" && (
        <Card><CardContent className="flex items-center gap-3 py-8 justify-center text-sm text-destructive">
          <AlertTriangle className="size-5" />
          Analysis failed{video.processingError ? `: ${video.processingError}` : "."} Is the StrokeLab Python service running?
        </CardContent></Card>
      )}

      {video.processingStatus === "DONE" && video.analysis && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricTile label="Stroke Tempo" value={video.analysis.strokeTempoHz} unit="Hz" />
            <MetricTile label="Body Roll" value={video.analysis.bodyRollDeg} unit="°" />
            <MetricTile label="Breathing Rate" value={video.analysis.breathingRatePerMin} unit="/min" />
            <MetricTile label="Recovery Symmetry" value={video.analysis.recoverySymmetryPct} unit="%" />
          </div>

          <Card>
            <CardContent className="relative aspect-video overflow-hidden rounded-lg bg-black p-0">
              <video ref={videoRef} src={video.storageUrl} controls className="h-full w-full" />
              <SkeletonOverlay videoRef={videoRef} landmarks={landmarks} />
            </CardContent>
          </Card>
          <p className="-mt-3 text-xs text-muted-foreground">
            Skeleton overlay and metrics are estimated from 2D single-camera pose landmarks — camera angle, frame rate, and occlusion (e.g. an arm underwater) can affect accuracy. Treat as decision support, not ground truth.
          </p>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Tagged Faults</CardTitle>
                <CardDescription>Coach-tagged, on top of the computed metrics above.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {video.analysis.faults.length === 0 && <p className="text-sm text-muted-foreground">No faults tagged yet.</p>}
                {video.analysis.faults.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => { if (videoRef.current) videoRef.current.currentTime = f.timestampInVideo; }}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-left text-sm hover:bg-muted/50"
                  >
                    <div>
                      <div className="font-medium">{f.faultType} <span className="text-xs text-muted-foreground">@ {f.timestampInVideo.toFixed(1)}s</span></div>
                      {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                    </div>
                    <Badge variant={SEVERITY_VARIANT[f.severity]}>{f.severity}</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>

            <FaultForm analysisId={video.analysis.id} studentId={video.studentId} currentTime={() => videoRef.current?.currentTime ?? 0} />
          </div>
        </>
      )}
    </div>
  );
}

function MetricTile({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <Card>
      <CardContent className="py-4">
        <div className="text-2xl font-semibold">{value != null ? value.toFixed(value < 10 ? 2 : 0) : "—"}<span className="text-sm text-muted-foreground">{unit}</span></div>
        <div className="mt-1 text-xs text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  );
}
