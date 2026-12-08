"use client";

import { useActionState, useEffect, useState } from "react";
import { updateStudentAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import type { Student } from "@prisma/client";

const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "COMPETITIVE", "ELITE"] as const;

function toDateInputValue(d: Date | null): string {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

export function EditStudentDialog({ student }: { student: Student }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateStudentAction, { error: null });

  useEffect(() => {
    if (!pending && state.error === null && open) {
      // Only close on an actual successful submit, not on first mount —
      // guarded by `open` so this doesn't fire before the form is ever used.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="size-3.5" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {student.name}&rsquo;s profile</DialogTitle>
          <DialogDescription>Changes apply immediately — this is the student&rsquo;s current profile, not a history entry.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={student.id} />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="studentCode">Student ID</Label>
              <Input id="studentCode" name="studentCode" defaultValue={student.studentCode} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" defaultValue={student.name} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="batch">Batch / Group</Label>
              <Input id="batch" name="batch" defaultValue={student.batch ?? ""} placeholder="Morning Squad A" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="dob">Date of birth</Label>
              <Input id="dob" name="dob" type="date" defaultValue={toDateInputValue(student.dob)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gender">Gender</Label>
              <Select name="gender" defaultValue={student.gender ?? undefined}>
                <SelectTrigger><SelectValue placeholder="Unspecified" /></SelectTrigger>
                <SelectContent>
                  {GENDERS.map((g) => <SelectItem key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="swimmingLevel">Level</Label>
              <Select name="swimmingLevel" defaultValue={student.swimmingLevel}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => <SelectItem key={l} value={l}>{l.charAt(0) + l.slice(1).toLowerCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="experienceYears">Years of experience</Label>
            <Input id="experienceYears" name="experienceYears" type="number" step="0.5" min="0" defaultValue={student.experienceYears ?? ""} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mainStrokes">Main strokes (comma-separated)</Label>
              <Input id="mainStrokes" name="mainStrokes" defaultValue={student.mainStrokes.join(", ")} placeholder="Freestyle, Butterfly" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mainEvents">Main events (comma-separated)</Label>
              <Input id="mainEvents" name="mainEvents" defaultValue={student.mainEvents.join(", ")} placeholder="100m Freestyle, 200m IM" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes">Coach notes</Label>
            <Textarea id="notes" name="notes" defaultValue={student.notes ?? ""} rows={3} />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="active" name="active" defaultChecked={student.active} />
            <Label htmlFor="active" className="font-normal">Active (unchecking marks them inactive, doesn&rsquo;t delete anything)</Label>
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
