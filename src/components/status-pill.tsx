import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AlertSeverity } from "@prisma/client";

const LABELS: Record<AlertSeverity, string> = {
  GOOD: "Good",
  NEEDS_ATTENTION: "Needs Attention",
  ALERT: "Alert",
};

const VARIANTS: Record<AlertSeverity, "good" | "warn" | "alert"> = {
  GOOD: "good",
  NEEDS_ATTENTION: "warn",
  ALERT: "alert",
};

/** The green/orange/red status pill used across dashboard, roster, and profile views. */
export function StatusPill({ severity, className, label }: { severity: AlertSeverity; className?: string; label?: string }) {
  return (
    <Badge variant={VARIANTS[severity]} className={cn(className)}>
      {label ?? LABELS[severity]}
    </Badge>
  );
}
