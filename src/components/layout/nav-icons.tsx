/**
 * Icon lookup for sidebar/mobile nav items. NavItem carries an icon NAME
 * (a plain string), never a component reference — Server Component layouts
 * build NAV_ITEMS and pass it as a prop into Sidebar/Topbar/MobileNav
 * (Client Components), and React can't serialize function values (like a
 * Lucide icon component) across that boundary. Resolving the actual icon
 * component here, inside client code, avoids that entirely.
 */
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  BarChart3,
  Video,
  ClipboardList,
  Wrench,
  Trophy,
  FileText,
  Sparkles,
  Bell,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";

export const NAV_ICONS = {
  LayoutDashboard,
  Users,
  UploadCloud,
  BarChart3,
  Video,
  ClipboardList,
  Wrench,
  Trophy,
  FileText,
  Sparkles,
  Bell,
  Settings,
  Target,
} satisfies Record<string, LucideIcon>;

export type NavIconName = keyof typeof NAV_ICONS;
