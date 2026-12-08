"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { StatusPill } from "@/components/status-pill";
import { formatSeconds } from "@/lib/utils";
import type { RosterRow } from "@/lib/queries/students";

export function RosterAnalyticsTable({ roster }: { roster: RosterRow[] }) {
  return (
    <Card>
      <CardHeader><CardTitle>Athlete Breakdown</CardTitle></CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Batch</TableHead>
              <TableHead>Latest Event</TableHead>
              <TableHead>Timing</TableHead>
              <TableHead>Change</TableHead>
              <TableHead>Physical Load</TableHead>
              <TableHead>Sleep</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roster.map((row) => (
              <TableRow key={row.student.id}>
                <TableCell>
                  <Link href={`/students/${row.student.id}`} className="font-medium hover:underline">{row.student.name}</Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{row.student.batch}</TableCell>
                <TableCell className="text-muted-foreground">{row.latestEvent ?? "—"}</TableCell>
                <TableCell>{formatSeconds(row.latestTiming)}</TableCell>
                <TableCell className={row.timingChangePct == null ? "" : row.timingChangePct > 0 ? "text-emerald-600" : "text-red-600"}>
                  {row.timingChangePct == null ? "—" : `${row.timingChangePct > 0 ? "+" : ""}${row.timingChangePct.toFixed(1)}%`}
                </TableCell>
                <TableCell>{row.latestPhysicalLoad?.toFixed(1) ?? "—"}</TableCell>
                <TableCell>{row.latestSleepHours?.toFixed(1) ?? "—"}h</TableCell>
                <TableCell><StatusPill severity={row.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
