"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw, Loader2 } from "lucide-react";

export function ScanButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/alerts/scan", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setResult(`Scanned ${data.studentsScanned} athletes, created ${data.alertsCreated} new alerts.`);
        router.refresh();
      } else {
        setResult(data.error ?? "Scan failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {result && <span className="text-xs text-muted-foreground">{result}</span>}
      <Button variant="navy" onClick={run} disabled={loading}>
        {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        Run Alert Scan
      </Button>
    </div>
  );
}
