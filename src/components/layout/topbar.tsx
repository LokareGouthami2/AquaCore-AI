import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { MobileNav } from "@/components/layout/mobile-nav";
import type { NavItem } from "@/components/layout/sidebar";

export function Topbar({
  title,
  userName,
  userRoleLabel,
  navItems,
}: {
  title: string;
  userName: string;
  userRoleLabel: string;
  navItems: NavItem[];
}) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-navy px-4 text-navy-foreground md:bg-card md:text-foreground md:px-6">
      <div className="flex items-center gap-3">
        <MobileNav items={navItems} />
        <h1 className="text-base font-semibold md:text-lg">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <div className="text-sm font-medium leading-tight">{userName}</div>
          <div className="text-xs text-muted-foreground">{userRoleLabel}</div>
        </div>
        <Avatar>
          <AvatarFallback>{initials(userName)}</AvatarFallback>
        </Avatar>
        <SignOutButton className="text-muted-foreground hover:text-foreground" />
      </div>
    </header>
  );
}
