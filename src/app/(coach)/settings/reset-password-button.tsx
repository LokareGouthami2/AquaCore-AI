"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { resetUserPasswordAction } from "./actions";
import { KeyRound, Loader2, Copy, Check } from "lucide-react";

export function ResetPasswordButton({ userId, userName }: { userId: string; userName: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleReset() {
    setError(null);
    startTransition(async () => {
      const res = await resetUserPasswordAction(userId);
      if (res.newPassword) {
        setResult(res.newPassword);
        setOpen(true);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <>
      <Button size="sm" variant="ghost" disabled={pending} onClick={handleReset}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
        Reset password
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New password for {userName}</DialogTitle>
            <DialogDescription>
              This is shown once and isn&rsquo;t stored anywhere in plain text — copy it now and share it with {userName}
              directly. They can change it themselves afterward from their own Settings page.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 font-mono text-sm">
            <span className="flex-1">{result}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (result) navigator.clipboard.writeText(result);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <DialogFooter>
            <Button variant="navy" onClick={() => setOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
