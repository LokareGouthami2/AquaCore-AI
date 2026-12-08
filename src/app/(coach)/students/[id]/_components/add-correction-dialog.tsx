"use client";

import { useActionState, useState } from "react";
import { addCorrectionAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const initialState = { error: null as string | null };

export function AddCorrectionDialog({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(addCorrectionAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus className="size-4" />Add Correction</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log a technical correction</DialogTitle></DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-date">Date</Label>
            <Input id="c-date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-description">Description</Label>
            <Textarea id="c-description" name="description" rows={3} required placeholder="e.g. Crossover entry on freestyle — drill with fist-closed catch." />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending} onClick={() => setTimeout(() => setOpen(false), 300)}>
              {pending ? "Saving…" : "Save correction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
