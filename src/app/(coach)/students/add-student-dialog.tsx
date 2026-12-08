"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createStudentAction, type StudentFormState } from "./actions";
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
} from "@/components/ui/dialog";
import { UserPlus } from "lucide-react";

const initialState: StudentFormState = { error: null, studentId: undefined };

export function AddStudentDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createStudentAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.studentId) {
      // Reacting to the server action's result (an external system, from
      // React's point of view) — the lint rule's suggested alternative of
      // deriving `open` from `state.studentId` during render doesn't work
      // here, since that would keep the dialog closed permanently after
      // the first successful submit instead of just once.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.push(`/students/${state.studentId}`);
    }
  }, [state.studentId, router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="navy">
          <UserPlus className="size-4" />
          Add Student
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a new student</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="studentCode">Student ID</Label>
              <Input id="studentCode" name="studentCode" placeholder="S051" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="batch">Batch</Label>
              <Input id="batch" name="batch" placeholder="Morning Squad A" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="dob">Date of birth</Label>
              <Input id="dob" name="dob" type="date" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mainEvents">Main events (comma-separated)</Label>
            <Input id="mainEvents" name="mainEvents" placeholder="100m Freestyle, 200m IM" />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create student"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
