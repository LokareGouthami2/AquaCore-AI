import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendLineChart } from "@/components/charts/trend-line-chart";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export async function LifestyleTab({ studentId }: { studentId: string }) {
  const records = await prisma.physicalRecord.findMany({
    where: { studentId },
    orderBy: { date: "asc" },
  });

  const physicalLoad = records.filter((r) => r.physicalLoad != null).map((r) => ({ date: formatDate(r.date), value: r.physicalLoad! }));
  const mentalLoad = records.filter((r) => r.mentalLoad != null).map((r) => ({ date: formatDate(r.date), value: r.mentalLoad! }));
  const sleep = records.filter((r) => r.sleepHours != null).map((r) => ({ date: formatDate(r.date), value: r.sleepHours! }));
  const weight = records.filter((r) => r.weight != null).map((r) => ({ date: formatDate(r.date), value: r.weight! }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Physical Load</CardTitle><CardDescription>0-10 scale, from coach and parent daily entries.</CardDescription></CardHeader>
        <CardContent><TrendLineChart data={physicalLoad} color="oklch(0.58 0.2 25)" /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Mental Load</CardTitle><CardDescription>0-10 scale.</CardDescription></CardHeader>
        <CardContent><TrendLineChart data={mentalLoad} color="oklch(0.55 0.18 300)" /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Sleep</CardTitle><CardDescription>Hours per night.</CardDescription></CardHeader>
        <CardContent><TrendLineChart data={sleep} color="oklch(0.55 0.14 240)" unit="h" /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Weight</CardTitle><CardDescription>kg, tracked over time.</CardDescription></CardHeader>
        <CardContent><TrendLineChart data={weight} color="oklch(0.6 0.1 155)" unit="kg" /></CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Recent Entries</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-2">
          {[...records].reverse().slice(0, 8).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-sm">
              <span className="text-muted-foreground">{formatDate(r.date)}</span>
              <span>PL {r.physicalLoad ?? "—"} · ML {r.mentalLoad ?? "—"} · Sleep {r.sleepHours ?? "—"}h</span>
              <Badge variant="outline">{r.source === "PARENT_ENTRY" ? "Parent" : r.source === "COACH_UPLOAD" ? "Excel Import" : "Coach"}</Badge>
            </div>
          ))}
          {records.length === 0 && <p className="text-sm text-muted-foreground">No physical records yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
