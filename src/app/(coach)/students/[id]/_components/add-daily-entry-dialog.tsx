"use client";

import { useActionState, useState } from "react";
import { addDailyEntryAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const initialState = { error: null as string | null };

export function AddDailyEntryDialog({ studentId, suggestedEvents }: { studentId: string; suggestedEvents: string[] }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(addDailyEntryAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" />
          Add Entry
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add daily entry</DialogTitle>
          <DialogDescription>Full coach control — timing, body measurements, load and sleep. Every entry is additive, never overwrites prior history.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="date">Date</Label>
            <Input id="date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="event">Event</Label>
              <Input id="event" name="event" list="events-list" placeholder="100m Freestyle" />
              <datalist id="events-list">
                {suggestedEvents.map((e) => <option key={e} value={e} />)}
              </datalist>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="timingSeconds">Timing (seconds)</Label>
              <Input id="timingSeconds" name="timingSeconds" type="number" step="0.01" placeholder="68.40" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="height">Height (cm)</Label>
              <Input id="height" name="height" type="number" step="0.1" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input id="weight" name="weight" type="number" step="0.1" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sleepHours">Sleep (hrs)</Label>
              <Input id="sleepHours" name="sleepHours" type="number" step="0.1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="physicalLoad">Physical load (0-10)</Label>
              <Input id="physicalLoad" name="physicalLoad" type="number" min={0} max={10} step="0.5" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mentalLoad">Mental load (0-10)</Label>
              <Input id="mentalLoad" name="mentalLoad" type="number" min={0} max={10} step="0.5" />
            </div>
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending} onClick={() => setTimeout(() => setOpen(false), 300)}>
              {pending ? "Saving…" : "Save entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
