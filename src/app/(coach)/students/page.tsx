import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getRosterWithStatus } from "@/lib/queries/students";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { StatusPill } from "@/components/status-pill";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatSeconds, initials } from "@/lib/utils";
import { AddStudentDialog } from "./add-student-dialog";

export const dynamic = "force-dynamic";

export default async function StudentsPage(props: {
  searchParams: Promise<{ batch?: string; q?: string }>;
}) {
  const searchParams = await props.searchParams;
  const batches = await prisma.student.findMany({
    where: { active: true },
    select: { batch: true },
    distinct: ["batch"],
  });

  const roster = await getRosterWithStatus({ batch: searchParams.batch });
  const q = searchParams.q?.toLowerCase().trim();
  const filtered = q
    ? roster.filter(
        (r) => r.student.name.toLowerCase().includes(q) || r.student.studentCode.toLowerCase().includes(q),
      )
    : roster;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Students</h2>
          <p className="text-sm text-muted-foreground">{filtered.length} of {roster.length} athletes</p>
        </div>
        <AddStudentDialog />
      </div>

      <Card>
        <CardContent className="px-0">
          <form className="flex flex-wrap items-center gap-3 border-b border-border px-5 pb-4">
            <input
              name="q"
              defaultValue={searchParams.q}
              placeholder="Search by name or student ID…"
              className="h-9 w-64 rounded-md border border-input bg-card px-3 text-sm shadow-sm"
            />
            <select name="batch" defaultValue={searchParams.batch ?? ""} className="h-9 rounded-md border border-input bg-card px-3 text-sm shadow-sm">
              <option value="">All batches</option>
              {batches.map((b) => b.batch && <option key={b.batch} value={b.batch}>{b.batch}</option>)}
            </select>
            <button type="submit" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Filter</button>
          </form>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Latest Event</TableHead>
                <TableHead>Timing</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.student.id}>
                  <TableCell>
                    <Link href={`/students/${row.student.id}`} className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{initials(row.student.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium hover:underline">{row.student.name}</div>
                        <div className="text-xs text-muted-foreground">{row.student.studentCode}</div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.student.batch}</TableCell>
                  <TableCell className="text-muted-foreground">{row.student.swimmingLevel}</TableCell>
                  <TableCell className="text-muted-foreground">{row.latestEvent ?? "—"}</TableCell>
                  <TableCell>{formatSeconds(row.latestTiming)}</TableCell>
                  <TableCell><StatusPill severity={row.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
