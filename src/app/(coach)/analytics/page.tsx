import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getPerformanceOverviewSeries } from "@/lib/queries/dashboard";
import { PerformanceOverviewChart } from "@/components/charts/performance-overview-chart";
import { AnalyticsFilters } from "./analytics-filters";
import { RosterAnalyticsTable } from "./roster-analytics-table";
import { getRosterWithStatus } from "@/lib/queries/students";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage(props: {
  searchParams: Promise<{ batch?: string; stroke?: string }>;
}) {
  const searchParams = await props.searchParams;

  const [batches, series, roster] = await Promise.all([
    prisma.student.findMany({ where: { active: true }, select: { batch: true }, distinct: ["batch"] }),
    getPerformanceOverviewSeries(12),
    getRosterWithStatus({ batch: searchParams.batch }),
  ]);

  const strokeOptions = ["Freestyle", "Backstroke", "Breaststroke", "Butterfly", "Individual Medley"];

  const filteredRoster = searchParams.stroke
    ? roster.filter((r) => r.student.mainStrokes.includes(searchParams.stroke!))
    : roster;

  // roster-wide averages for the filtered set, computed live from PhysicalRecord
  const studentIds = filteredRoster.map((r) => r.student.id);
  const physicalAgg = studentIds.length
    ? await prisma.physicalRecord.aggregate({
        where: { studentId: { in: studentIds } },
        _avg: { physicalLoad: true, mentalLoad: true, sleepHours: true },
      })
    : { _avg: { physicalLoad: null, mentalLoad: null, sleepHours: null } };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Analytics</h2>
        <p className="text-sm text-muted-foreground">Auto-generated trends across the roster — no manual chart building.</p>
      </div>

      <AnalyticsFilters batches={batches.map((b) => b.batch).filter((b): b is string => !!b)} strokes={strokeOptions} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Timing Trend (12 months)</CardTitle>
            <CardDescription>Roster-wide improved/stable/declined counts, month over month.</CardDescription>
          </CardHeader>
          <CardContent><PerformanceOverviewChart data={series} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Roster Averages</CardTitle><CardDescription>{filteredRoster.length} athletes in current filter</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-3">
            <AvgRow label="Physical Load" value={physicalAgg._avg.physicalLoad} suffix="/10" />
            <AvgRow label="Mental Load" value={physicalAgg._avg.mentalLoad} suffix="/10" />
            <AvgRow label="Sleep" value={physicalAgg._avg.sleepHours} suffix="h" />
          </CardContent>
        </Card>
      </div>

      <RosterAnalyticsTable roster={filteredRoster} />
    </div>
  );
}

function AvgRow({ label, value, suffix }: { label: string; value: number | null; suffix: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value != null ? `${value.toFixed(1)}${suffix}` : "—"}</span>
    </div>
  );
}
