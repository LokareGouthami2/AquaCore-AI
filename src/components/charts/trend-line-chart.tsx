"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface TrendPoint {
  date: string; // pre-formatted label
  value: number;
}

export function TrendLineChart({
  data,
  color = "oklch(0.5 0.14 240)",
  unit,
  reverseYAxis = false,
  height = 240,
}: {
  data: TrendPoint[];
  color?: string;
  unit?: string;
  reverseYAxis?: boolean;
  height?: number;
}) {
  if (!data.length) {
    return <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">No data recorded yet.</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
        <YAxis
          tick={{ fontSize: 11 }}
          stroke="var(--color-muted-foreground)"
          reversed={reverseYAxis}
          domain={["auto", "auto"]}
        />
        <Tooltip
          formatter={(value) => [`${value}${unit ?? ""}`, ""] as [string, string]}
          contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
        />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
