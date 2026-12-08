"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { UploadCloud, Loader2 } from "lucide-react";

export function UploadVideoDialog({ students }: { students: { id: string; name: string }[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(formData: FormData) {
    setUploading(true);
    setProgress(0);
    setError(null);
    try {
      const studentId = String(formData.get("studentId") ?? "");
      const event = String(formData.get("event") ?? "");
      const file = fileRef.current?.files?.[0];
      if (!studentId) throw new Error("Select a student.");
      if (!event) throw new Error("Enter the stroke/event.");
      if (!file) throw new Error("Choose a video file.");

      // Uploads straight from the browser to Vercel Blob storage — the
      // video never passes through our server, which would otherwise
      // reject anything over 4.5MB outright (every real video is bigger).
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/stroke-lab/upload",
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });

      const res = await fetch("/api/stroke-lab/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId, event, blobUrl: blob.url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");

      setOpen(false);
      router.push(`/stroke-lab/${data.videoId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="navy"><UploadCloud className="size-4" />Upload Video</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload a technique video</DialogTitle>
          <DialogDescription>Runs through MediaPipe Pose in the background — this can take a little while for longer clips.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="studentId">Student</Label>
            <Select name="studentId" defaultValue={searchParams.get("studentId") ?? undefined}>
              <SelectTrigger><SelectValue placeholder="Select a student" /></SelectTrigger>
              <SelectContent>
                {students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event">Stroke / event</Label>
            <Input id="event" name="event" placeholder="Freestyle" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="file">Video file</Label>
            <Input ref={fileRef} id="file" name="file" type="file" accept="video/mp4,video/quicktime,video/x-msvideo,video/webm" required />
          </div>
          {uploading && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={uploading}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
              {uploading ? `Uploading… ${progress}%` : "Upload & analyze"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
