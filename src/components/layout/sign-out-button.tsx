"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/sign-out";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className={className ?? "flex items-center gap-2 text-sm text-navy-foreground/70 hover:text-navy-foreground"}
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </form>
  );
}
