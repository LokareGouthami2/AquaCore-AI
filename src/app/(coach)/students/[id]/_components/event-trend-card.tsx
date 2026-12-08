"use client";

import { useState } from "react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { TrendLineChart, type TrendPoint } from "@/components/charts/trend-line-chart";

export function EventTrendCard({ seriesByEvent }: { seriesByEvent: Record<string, TrendPoint[]> }) {
  const events = Object.keys(seriesByEvent);
  const [selected, setSelected] = useState(events[0] ?? "");

  if (events.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No events recorded for this athlete yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <Select value={selected} onValueChange={setSelected}>
        <SelectTrigger className="w-56">
          <SelectValue placeholder="Select an event" />
        </SelectTrigger>
        <SelectContent>
          {events.map((ev) => (
            <SelectItem key={ev} value={ev}>{ev}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {/* lower is faster, so invert the axis to make "improving" read as an upward line */}
      <TrendLineChart data={seriesByEvent[selected] ?? []} reverseYAxis unit="s" />
    </div>
  );
}
