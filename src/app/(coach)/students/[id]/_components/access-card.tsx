"use client";

import { useState, useTransition } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { createLoginAction } from "../actions";
import { ResetPasswordButton } from "@/app/(coach)/settings/reset-password-button";
import { KeyRound, Loader2, Copy, Check, UserPlus } from "lucide-react";

interface LinkedUser { id: string; name: string; email: string }

export function AccessCard({
  studentId,
  studentName,
  studentUser,
  parentUsers,
}: {
  studentId: string;
  studentName: string;
  studentUser: LinkedUser | null;
  parentUsers: LinkedUser[];
}) {
  return (
    <Card>
      <CardHeader><CardTitle>Login Access</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div>
          <div className="mb-1 text-xs font-medium text-muted-foreground">Student login</div>
          {studentUser ? (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate">{studentUser.email}</span>
              <ResetPasswordButton userId={studentUser.id} userName={studentUser.name} />
            </div>
          ) : (
            <CreateLoginDialog studentId={studentId} studentName={studentName} role="STUDENT" trigger="Create student login" />
          )}
        </div>

        <div>
          <div className="mb-1 text-xs font-medium text-muted-foreground">Parent login{parentUsers.length !== 1 ? "s" : ""}</div>
          {parentUsers.length === 0 && <p className="text-muted-foreground">No parent account yet.</p>}
          <div className="flex flex-col gap-1.5">
            {parentUsers.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{p.email}</span>
                <ResetPasswordButton userId={p.id} userName={p.name} />
              </div>
            ))}
          </div>
          <div className="mt-2">
            <CreateLoginDialog studentId={studentId} studentName={studentName} role="PARENT" trigger="Add parent login" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateLoginDialog({
  studentId,
  studentName,
  role,
  trigger,
}: {
  studentId: string;
  studentName: string;
  role: "STUDENT" | "PARENT";
  trigger: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [name, setName] = useState(role === "STUDENT" ? studentName : "");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await createLoginAction(studentId, role, email, name);
      if (res.newPassword) setResult(res.newPassword);
      else setError(res.error);
    });
  }

  function reset() {
    setOpen(false);
    setEmail("");
    setName(role === "STUDENT" ? studentName : "");
    setError(null);
    setResult(null);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : reset())}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <UserPlus className="size-3.5" />
          {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent>
        {result ? (
          <>
            <DialogHeader>
              <DialogTitle>Login created</DialogTitle>
              <DialogDescription>
                This password is shown once and isn&rsquo;t stored anywhere in plain text — copy it now and share it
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
                  navigator.clipboard.writeText(result);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <DialogFooter>
              <Button variant="navy" onClick={reset}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{role === "STUDENT" ? "Create student login" : "Add parent login"}</DialogTitle>
              <DialogDescription>
                {role === "STUDENT"
                  ? `${studentName} will be able to sign in and see their own dashboard.`
                  : `A parent will be able to sign in and see ${studentName}&rsquo;s dashboard. You can add more than one parent.`}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`login-name-${role}`}>Name</Label>
                <Input id={`login-name-${role}`} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`login-email-${role}`}>Email</Label>
                <Input id={`login-email-${role}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="parent@example.com" required />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={reset} disabled={pending}>Cancel</Button>
              <Button variant="navy" onClick={submit} disabled={pending || !email}>
                {pending ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
                Create login
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
