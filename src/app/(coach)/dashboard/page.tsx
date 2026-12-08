import { getDashboardStats, getPerformanceOverviewSeries, getTopAlerts, getRecentImportSummary } from "@/lib/queries/dashboard";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PerformanceOverviewChart } from "@/components/charts/performance-overview-chart";
import { StatusPill } from "@/components/status-pill";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { formatDate, formatSeconds } from "@/lib/utils";
import Link from "next/link";
import { Users, TrendingUp, AlertTriangle, Activity, UploadCloud, ArrowUpRight, ArrowDownRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, series, topAlerts, recentImport] = await Promise.all([
    getDashboardStats(),
    getPerformanceOverviewSeries(),
    getTopAlerts(),
    getRecentImportSummary(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Students" value={stats.totalStudents} icon={Users} />
        <StatCard label="Improving" value={stats.improving} icon={TrendingUp} tone="good" />
        <StatCard label="Needs Attention" value={stats.needsAttention} icon={Activity} tone="warn" />
        <StatCard label="Active Alerts" value={stats.alertCount} icon={AlertTriangle} tone="alert" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Performance Overview</CardTitle>
            <CardDescription>Roster-wide personal-best trend, month over month, computed from all recorded event timings.</CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceOverviewChart data={series} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Top Alerts</CardTitle>
              <CardDescription>Highest severity, most recent first.</CardDescription>
            </div>
            <Link href="/alerts" className="text-xs font-medium text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {topAlerts.length === 0 && <p className="text-sm text-muted-foreground">No open alerts. Roster is in good shape.</p>}
            {topAlerts.map((alert) => (
              <Link
                key={alert.id}
                href={`/students/${alert.studentId}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-muted/50"
              >
                <div>
                  <div className="font-medium">{alert.student.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{alert.message}</div>
                </div>
                <StatusPill severity={alert.severity} className="shrink-0" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {recentImport && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <UploadCloud className="size-5" />
              </div>
              <div>
                <div className="text-sm font-medium">
                  Last import: {recentImport.filename}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(recentImport.uploadedAt)} by {recentImport.uploadedBy.name} · {recentImport.successCount}/{recentImport.totalRecords} rows imported
                  {recentImport.errorCount > 0 && `, ${recentImport.errorCount} errors`}
                </div>
              </div>
            </div>
            <Link href="/upload" className="text-xs font-medium text-primary hover:underline">Upload new data →</Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent Student Activity</CardTitle>
          <CardDescription>Latest recorded event, timing, physical/mental load and sleep per athlete.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Latest Event</TableHead>
                <TableHead>Timing</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Physical Load</TableHead>
                <TableHead>Mental Load</TableHead>
                <TableHead>Sleep</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.roster.slice(0, 12).map((row) => (
                <TableRow key={row.student.id} className="cursor-pointer">
                  <TableCell>
                    <Link href={`/students/${row.student.id}`} className="font-medium hover:underline">
                      {row.student.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">{row.student.studentCode} · {row.student.batch}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.latestEvent ?? "—"}</TableCell>
                  <TableCell>{formatSeconds(row.latestTiming)}</TableCell>
                  <TableCell>
                    {row.timingChangePct == null ? (
                      "—"
                    ) : (
                      <span className={`inline-flex items-center gap-0.5 text-xs ${row.timingChangePct > 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {row.timingChangePct > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                        {Math.abs(row.timingChangePct).toFixed(1)}%
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{row.latestPhysicalLoad?.toFixed(1) ?? "—"}</TableCell>
                  <TableCell>{row.latestMentalLoad?.toFixed(1) ?? "—"}</TableCell>
                  <TableCell>{row.latestSleepHours?.toFixed(1) ?? "—"}h</TableCell>
                  <TableCell><StatusPill severity={row.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
