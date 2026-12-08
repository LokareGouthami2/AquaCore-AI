import { redirect } from "next/navigation";
import { requireParentSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ParentPortalHome() {
  const { linkedStudentIds } = await requireParentSession();

  if (linkedStudentIds.length === 0) {
    return <p className="text-sm text-muted-foreground">No students are linked to your account yet. Contact your coach.</p>;
  }
  if (linkedStudentIds.length === 1) {
    redirect(`/portal/${linkedStudentIds[0]}`);
  }

  const students = await prisma.student.findMany({ where: { id: { in: linkedStudentIds } } });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Your Children</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {students.map((s) => (
          <Link key={s.id} href={`/portal/${s.id}`}>
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="flex items-center gap-3">
                <Avatar className="size-11"><AvatarFallback>{initials(s.name)}</AvatarFallback></Avatar>
                <div>
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.batch}</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
