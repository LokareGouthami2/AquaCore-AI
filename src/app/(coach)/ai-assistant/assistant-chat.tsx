"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Sparkles, Send, Loader2, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const QUICK_ACTIONS = [
  "Which athletes need my attention?",
  "Show students with declining performance",
  "Show unresolved technical corrections",
];

export function AssistantChat({ students }: { students: { id: string; name: string; studentCode: string }[] }) {
  const [studentId, setStudentId] = useState<string>("__all__");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai-assistant/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: studentId === "__all__" ? null : studentId,
          message: text,
          history: newMessages.slice(0, -1),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed.");
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const selectedName = studentId === "__all__" ? "All Athletes" : students.find((s) => s.id === studentId)?.name;

  return (
    <Card className="flex flex-1 flex-col overflow-hidden">
      <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <span className="text-xs text-muted-foreground">Scope:</span>
          <Select value={studentId} onValueChange={(v) => { setStudentId(v); setMessages([]); }}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Athletes</SelectItem>
              {students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.studentCode})</SelectItem>)}
            </SelectContent>
          </Select>
          {studentId !== "__all__" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => send(`Generate monthly report for ${selectedName}`)}
              disabled={loading}
            >
              Generate monthly report for {selectedName}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((q) => (
            <Button key={q} size="sm" variant="outline" onClick={() => send(q)} disabled={loading}>
              {q}
            </Button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto rounded-lg border border-border bg-muted/30 p-4">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <Sparkles className="size-6" />
              Ask a question about {selectedName ?? "an athlete"}, or use a quick action above.
            </div>
          )}
          <div className="flex flex-col gap-3">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "assistant" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy text-navy-foreground">
                    <Sparkles className="size-3.5" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[75%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-sm",
                    m.role === "user" ? "bg-primary text-primary-foreground" : "card-surface",
                  )}
                >
                  {m.content}
                </div>
                {m.role === "user" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <User className="size-3.5" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Thinking…
              </div>
            )}
          </div>
          <div ref={bottomRef} />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${selectedName ?? "your athletes"}…`}
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="size-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
