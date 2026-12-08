"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export function AnalyticsFilters({ batches, strokes }: { batches: string[]; strokes: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "__all__") params.delete(key);
    else params.set(key, value);
    router.push(`/analytics?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Select value={searchParams.get("batch") ?? "__all__"} onValueChange={(v) => setParam("batch", v)}>
        <SelectTrigger className="w-52"><SelectValue placeholder="All batches" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All batches</SelectItem>
          {batches.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={searchParams.get("stroke") ?? "__all__"} onValueChange={(v) => setParam("stroke", v)}>
        <SelectTrigger className="w-52"><SelectValue placeholder="All strokes" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All strokes</SelectItem>
          {strokes.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
