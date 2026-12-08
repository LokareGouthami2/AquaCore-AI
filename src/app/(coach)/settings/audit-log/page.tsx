import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function AuditLogPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { timestamp: "desc" },
    take: 200,
    include: { user: { select: { name: true, role: true } } },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Audit Log</h2>
        <p className="text-sm text-muted-foreground">Every mutating action across the system — coach/admin only.</p>
      </div>
      <Card>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                <th className="px-5 py-2">Time</th><th className="px-3 py-2">User</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Entity</th><th className="px-3 py-2">Diff</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 whitespace-nowrap text-muted-foreground">{formatDate(l.timestamp)}</td>
                  <td className="px-3 py-2.5">{l.user ? `${l.user.name} (${l.user.role})` : "System"}</td>
                  <td className="px-3 py-2.5 font-medium text-foreground">{l.action}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{l.entityType}{l.entityId ? ` #${l.entityId.slice(-6)}` : ""}</td>
                  <td className="px-3 py-2.5 max-w-sm truncate text-xs text-muted-foreground">{l.diff ? JSON.stringify(l.diff) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
