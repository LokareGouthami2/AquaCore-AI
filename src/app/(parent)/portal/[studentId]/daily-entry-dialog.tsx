"use client";

import { useActionState, useState } from "react";
import { parentDailyEntryAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const initialState = { error: null as string | null };

export function ParentDailyEntryDialog({ studentId, suggestedEvents }: { studentId: string; suggestedEvents: string[] }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(parentDailyEntryAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="navy"><Plus className="size-4" />Add Daily Entry</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add daily entry</DialogTitle>
          <DialogDescription>
            Body measurements, event timings, physical/mental load and sleep hours. Tagged as a parent entry — it never overwrites coach-recorded data for the same date.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="p-date">Date</Label>
            <Input id="p-date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-event">Event</Label>
              <Input id="p-event" name="event" list="p-events-list" placeholder="100m Freestyle" />
              <datalist id="p-events-list">{suggestedEvents.map((e) => <option key={e} value={e} />)}</datalist>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-timing">Timing (seconds)</Label>
              <Input id="p-timing" name="timingSeconds" type="number" step="0.01" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-height">Height (cm)</Label>
              <Input id="p-height" name="height" type="number" step="0.1" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-weight">Weight (kg)</Label>
              <Input id="p-weight" name="weight" type="number" step="0.1" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-sleep">Sleep (hrs)</Label>
              <Input id="p-sleep" name="sleepHours" type="number" step="0.1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-pload">Physical load (0-10)</Label>
              <Input id="p-pload" name="physicalLoad" type="number" min={0} max={10} step="0.5" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-mload">Mental load (0-10)</Label>
              <Input id="p-mload" name="mentalLoad" type="number" min={0} max={10} step="0.5" />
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
