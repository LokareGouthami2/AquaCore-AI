"use client";

import { useActionState, useState } from "react";
import { addGoalAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const initialState = { error: null as string | null };

export function AddGoalDialog({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(addGoalAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus className="size-4" />Add Goal</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add goal</DialogTitle></DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" required placeholder="Break 68s in 100m Freestyle" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="targetEvent">Target event</Label>
              <Input id="targetEvent" name="targetEvent" placeholder="100m Freestyle" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="targetValueSeconds">Target time (s)</Label>
              <Input id="targetValueSeconds" name="targetValueSeconds" type="number" step="0.01" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="targetDate">Target date</Label>
            <Input id="targetDate" name="targetDate" type="date" />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending} onClick={() => setTimeout(() => setOpen(false), 300)}>
              {pending ? "Saving…" : "Save goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
