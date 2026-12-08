"use client";

import { useActionState, useState } from "react";
import { addObservationAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const initialState = { error: null as string | null };

export function AddObservationDialog({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(addObservationAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus className="size-4" />Add Observation</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add coach observation</DialogTitle></DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="obs-date">Date</Label>
            <Input id="obs-date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="effortRating">Effort (1-5)</Label>
              <Input id="effortRating" name="effortRating" type="number" min={1} max={5} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="disciplineRating">Discipline (1-5)</Label>
              <Input id="disciplineRating" name="disciplineRating" type="number" min={1} max={5} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="focusRating">Focus (1-5)</Label>
              <Input id="focusRating" name="focusRating" type="number" min={1} max={5} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="technicalProblem">Technical problem (optional)</Label>
            <Input id="technicalProblem" name="technicalProblem" placeholder="e.g. Late breath rotation" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" rows={3} />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending} onClick={() => setTimeout(() => setOpen(false), 300)}>
              {pending ? "Saving…" : "Save observation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
