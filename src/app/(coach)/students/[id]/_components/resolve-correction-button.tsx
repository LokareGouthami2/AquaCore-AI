"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { resolveCorrectionAction } from "../actions";
import { Check } from "lucide-react";

export function ResolveCorrectionButton({ studentId, correctionId }: { studentId: string; correctionId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(() => resolveCorrectionAction(studentId, correctionId))}
    >
      <Check className="size-4" />
      {pending ? "Resolving…" : "Mark resolved"}
    </Button>
  );
}
