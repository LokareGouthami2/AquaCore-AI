import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { ThemeSwitcher } from "@/components/settings/theme-switcher";
import { getTheme } from "@/lib/theme";
import { ResetPasswordButton } from "./reset-password-button";

export default async function SettingsPage() {
  const [users, theme] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      include: { studentProfile: { select: { name: true } }, parentLinks: { include: { student: { select: { name: true } } } } },
    }),
    getTheme(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Settings & Accounts</h2>
          <p className="text-sm text-muted-foreground">Your own preferences, plus account management (coach/admin-only).</p>
        </div>
        <Link href="/settings/audit-log" className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-navy-foreground">View Audit Log</Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ThemeSwitcher current={theme} />
        <ChangePasswordForm />
      </div>

      <Card>
        <CardHeader><CardTitle>All Accounts ({users.length})</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                <th className="px-5 py-2">Name</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Linked</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Access</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium text-foreground">{u.name}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{u.email}</td>
                  <td className="px-3 py-2.5"><Badge variant="outline">{u.role.replaceAll("_", " ")}</Badge></td>
                  <td className="px-3 py-2.5 text-muted-foreground">
                    {u.studentProfile?.name ?? (u.parentLinks.map((l) => l.student.name).join(", ") || "—")}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant={u.active ? "good" : "alert"}>{u.active ? "Active" : "Disabled"}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <ResetPasswordButton userId={u.id} userName={u.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
