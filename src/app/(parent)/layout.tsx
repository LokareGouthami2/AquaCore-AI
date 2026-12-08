import { AquaticBackground } from "@/components/layout/aquatic-background";
import { requireParentSession } from "@/lib/session";
import { Sidebar, type NavItem } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

const NAV_ITEMS: NavItem[] = [
  { href: "/portal", label: "Overview", icon: "LayoutDashboard" },
  { href: "/portal/goals", label: "Goals", icon: "Target" },
  { href: "/portal/reports", label: "Reports", icon: "FileText" },
  { href: "/portal/settings", label: "Settings", icon: "Settings" },
];

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireParentSession();

  return (
    <div className="aquatic-dashboard isolate flex min-h-screen">
      <AquaticBackground />
      <Sidebar items={NAV_ITEMS} roleLabel="Parent" />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar title="AquaCore AI" userName={user.name} userRoleLabel="Parent" navItems={NAV_ITEMS} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
