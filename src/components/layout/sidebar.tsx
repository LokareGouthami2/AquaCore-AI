"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Waves } from "lucide-react";
import { NAV_ICONS, type NavIconName } from "@/components/layout/nav-icons";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

export function Sidebar({ items, roleLabel }: { items: NavItem[]; roleLabel: string }) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-navy text-navy-foreground md:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-navy-muted">
          <Waves className="size-5" />
        </div>
        <div>
          <div className="text-sm font-semibold leading-tight">AquaCore AI</div>
          <div className="text-[11px] text-navy-foreground/60">{roleLabel}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = NAV_ICONS[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-navy-foreground/10 font-medium text-navy-foreground"
                  : "text-navy-foreground/65 hover:bg-navy-foreground/5 hover:text-navy-foreground",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
