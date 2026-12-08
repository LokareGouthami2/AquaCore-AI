import { AquaticBackground } from "@/components/layout/aquatic-background";
import { requireStudentSession } from "@/lib/session";
import { Sidebar, type NavItem } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

const NAV_ITEMS: NavItem[] = [
  { href: "/my", label: "My Progress", icon: "LayoutDashboard" },
  { href: "/my/settings", label: "Settings", icon: "Settings" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStudentSession();

  return (
    <div className="aquatic-dashboard isolate flex min-h-screen">
      <AquaticBackground />
      <Sidebar items={NAV_ITEMS} roleLabel="Student" />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar title="AquaCore AI" userName={user.name} userRoleLabel="Student" navItems={NAV_ITEMS} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
