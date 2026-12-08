"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

export type PerformanceOverviewPoint = { month: string; improved: number; declined: number; stable: number };

/** Roster-wide PB-improved/declining/stable trend, bucketed by month — driven entirely by EventTiming history. */
export function PerformanceOverviewChart({ data }: { data: PerformanceOverviewPoint[] }) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Not enough timing history yet to chart a trend.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
        <YAxis tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: "var(--color-card)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="improved" name="Improved" stroke="oklch(0.55 0.14 155)" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="stable" name="Stable" stroke="oklch(0.6 0.02 250)" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="declined" name="Declined" stroke="oklch(0.58 0.2 25)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
