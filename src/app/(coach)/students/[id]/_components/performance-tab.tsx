import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatSeconds } from "@/lib/utils";
import { AddDailyEntryDialog } from "./add-daily-entry-dialog";

const SOURCE_LABEL: Record<string, string> = {
  COACH_UPLOAD: "Excel Import",
  PARENT_ENTRY: "Parent Entry",
  MANUAL_COACH_ENTRY: "Coach Entry",
};

export async function PerformanceTab({ studentId, mainEvents }: { studentId: string; mainEvents: string[] }) {
  const timings = await prisma.eventTiming.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
  });

  // best (lowest) timing per event, used to badge PB rows below
  const bestSecondsByEvent = new Map<string, number>();
  for (const t of timings) {
    const cur = bestSecondsByEvent.get(t.event);
    if (cur == null || t.timingSeconds < cur) bestSecondsByEvent.set(t.event, t.timingSeconds);
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Timing History</CardTitle>
          <CardDescription>Every recorded EventTiming row for this athlete — additive-only, full history.</CardDescription>
        </div>
        <AddDailyEntryDialog studentId={studentId} suggestedEvents={mainEvents} />
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Timing</TableHead>
              <TableHead>Meet</TableHead>
              <TableHead>Source</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {timings.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No timings recorded yet.</TableCell></TableRow>
            )}
            {timings.map((t) => {
              const isPB = bestSecondsByEvent.get(t.event) === t.timingSeconds;
              return (
                <TableRow key={t.id}>
                  <TableCell className="text-muted-foreground">{formatDate(t.date)}</TableCell>
                  <TableCell>{t.event}</TableCell>
                  <TableCell className="font-medium">
                    {formatSeconds(t.timingSeconds)}
                    {isPB && <Badge variant="good" className="ml-2">PB</Badge>}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{t.meetName ?? "—"}</TableCell>
                  <TableCell><Badge variant="outline">{SOURCE_LABEL[t.source]}</Badge></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
