"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { resolveAlertAction } from "./actions";
import { Check } from "lucide-react";

export function ResolveButton({ alertId }: { alertId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => startTransition(() => resolveAlertAction(alertId))}>
      <Check className="size-4" />
      {pending ? "Resolving…" : "Resolve"}
    </Button>
  );
}
