"use client";

import { useActionState } from "react";
import { addFaultAction } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Crosshair } from "lucide-react";
import { useRef } from "react";

const initialState = { error: null as string | null };

export function FaultForm({
  analysisId,
  studentId,
  currentTime,
}: {
  analysisId: string;
  studentId: string;
  currentTime: () => number;
}) {
  const [state, formAction, pending] = useActionState(addFaultAction, initialState);
  const timestampRef = useRef<HTMLInputElement>(null);

  return (
    <Card>
      <CardHeader><CardTitle>Tag a fault</CardTitle></CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="analysisId" value={analysisId} />
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="faultType">Fault type</Label>
            <Input id="faultType" name="faultType" required placeholder="e.g. Late breath rotation" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="severity">Severity</Label>
              <Select name="severity" defaultValue="MODERATE">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MINOR">Minor</SelectItem>
                  <SelectItem value="MODERATE">Moderate</SelectItem>
                  <SelectItem value="MAJOR">Major</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="timestampInVideo">Timestamp (s)</Label>
              <div className="flex gap-1.5">
                <Input ref={timestampRef} id="timestampInVideo" name="timestampInVideo" type="number" step="0.1" min={0} required defaultValue={0} />
                <Button type="button" variant="outline" size="icon" title="Use current video time" onClick={() => {
                  if (timestampRef.current) timestampRef.current.value = currentTime().toFixed(1);
                }}>
                  <Crosshair className="size-4" />
                </Button>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" rows={2} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="createCorrection" />
            Also create a linked correction
          </label>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Tag fault"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
