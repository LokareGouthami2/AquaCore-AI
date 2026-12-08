import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function CorrectionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const corrections = await prisma.correction.findMany({
    where: status ? { status: status as "OPEN" | "RESOLVED" } : undefined,
    orderBy: { date: "desc" },
    include: { student: { select: { id: true, name: true, studentCode: true } }, faults: true },
  });

  const openCount = corrections.filter((c) => c.status === "OPEN").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Corrections</h2>
          <p className="text-sm text-muted-foreground">{openCount} open across the roster.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/corrections" className={`rounded-lg px-3 py-1.5 text-sm ${!status ? "bg-navy text-navy-foreground" : "border border-border"}`}>All</Link>
          <Link href="/corrections?status=OPEN" className={`rounded-lg px-3 py-1.5 text-sm ${status === "OPEN" ? "bg-navy text-navy-foreground" : "border border-border"}`}>Open</Link>
          <Link href="/corrections?status=RESOLVED" className={`rounded-lg px-3 py-1.5 text-sm ${status === "RESOLVED" ? "bg-navy text-navy-foreground" : "border border-border"}`}>Resolved</Link>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {corrections.map((c) => (
          <Card key={c.id}>
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/students/${c.student.id}`} className="text-sm font-medium text-foreground hover:underline">{c.student.name}</Link>
                <Badge variant={c.status === "OPEN" ? "warn" : "good"}>{c.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{c.description}</p>
              <p className="text-xs text-muted-foreground">{formatDate(c.date)}{c.faults.length > 0 && ` · ${c.faults.length} StrokeLab fault(s)`}</p>
            </CardContent>
          </Card>
        ))}
        {corrections.length === 0 && <p className="text-sm text-muted-foreground">No corrections found.</p>}
      </div>
    </div>
  );
}
