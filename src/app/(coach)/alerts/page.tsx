import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { StatusPill } from "@/components/status-pill";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { ScanButton } from "./scan-button";
import { ResolveButton } from "./resolve-button";

export const dynamic = "force-dynamic";

export default async function AlertsPage(props: { searchParams: Promise<{ severity?: string; studentId?: string }> }) {
  const searchParams = await props.searchParams;

  const alerts = await prisma.alert.findMany({
    where: {
      resolvedStatus: "OPEN",
      ...(searchParams.severity ? { severity: searchParams.severity as never } : {}),
      ...(searchParams.studentId ? { studentId: searchParams.studentId } : {}),
    },
    include: { student: { select: { id: true, name: true, studentCode: true } } },
    orderBy: [{ severity: "desc" }, { generatedAt: "desc" }],
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Alerts</h2>
          <p className="text-sm text-muted-foreground">{alerts.length} open alerts, derived from thresholds on real data.</p>
        </div>
        <ScanButton />
      </div>

      <div className="flex flex-col gap-3">
        {alerts.length === 0 && (
          <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No open alerts. Run a scan to check for new ones.</CardContent></Card>
        )}
        {alerts.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Link href={`/students/${a.student.id}`} className="font-medium hover:underline">{a.student.name}</Link>
                  <StatusPill severity={a.severity} />
                  <span className="text-xs text-muted-foreground">{a.type.replace(/_/g, " ")}</span>
                </div>
                <p className="mt-1 text-sm">{a.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">Generated {formatDate(a.generatedAt)}</p>
              </div>
              <ResolveButton alertId={a.id} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
