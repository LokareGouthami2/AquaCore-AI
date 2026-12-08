import { AquaticBackground } from "@/components/layout/aquatic-background";
import { requireCoachSession } from "@/lib/session";
import { Sidebar, type NavItem } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/students", label: "Students", icon: "Users" },
  { href: "/upload", label: "Upload Data", icon: "UploadCloud" },
  { href: "/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/stroke-lab", label: "StrokeLab", icon: "Video" },
  { href: "/observations", label: "Observations", icon: "ClipboardList" },
  { href: "/corrections", label: "Corrections", icon: "Wrench" },
  { href: "/competitions", label: "Competitions", icon: "Trophy" },
  { href: "/reports", label: "Reports", icon: "FileText" },
  { href: "/ai-assistant", label: "AI Assistant", icon: "Sparkles" },
  { href: "/alerts", label: "Alerts", icon: "Bell" },
  { href: "/settings", label: "Settings", icon: "Settings" },
];

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCoachSession();

  return (
    <div className="aquatic-dashboard isolate flex min-h-screen">
      <AquaticBackground />
      <Sidebar items={NAV_ITEMS} roleLabel="Coach / Admin" />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar
          title="AquaCore AI"
          userName={user.name ?? "Coach"}
          userRoleLabel="Coach / Admin"
          navItems={NAV_ITEMS}
        />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
