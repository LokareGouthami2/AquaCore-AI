import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPersonalBests, getStudentStatus } from "@/lib/queries/students";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusPill } from "@/components/status-pill";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatDate, formatSeconds, initials } from "@/lib/utils";
import { OverviewTab } from "./_components/overview-tab";
import { PerformanceTab } from "./_components/performance-tab";
import { LifestyleTab } from "./_components/lifestyle-tab";
import { CoachTab } from "./_components/coach-tab";
import { CorrectionsTab } from "./_components/corrections-tab";
import { StrokeLabTab } from "./_components/stroke-lab-tab";
import { HistoryTab } from "./_components/history-tab";
import { EditStudentDialog } from "./_components/edit-student-dialog";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) notFound();

  const [status, personalBests] = await Promise.all([getStudentStatus(id), getPersonalBests(id)]);

  return (
    <div className="flex flex-col gap-5">
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="text-lg">{initials(student.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{student.name}</h2>
              <StatusPill severity={status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{student.studentCode}</span>
              <span>·</span>
              <span>{student.batch ?? "Unassigned batch"}</span>
              <span>·</span>
              <span>{student.swimmingLevel}</span>
              {student.dob && (
                <>
                  <span>·</span>
                  <span>DOB {formatDate(student.dob)}</span>
                </>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {student.mainStrokes.map((s) => (
                <Badge key={s} variant="outline">{s}</Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {personalBests.slice(0, 3).map((pb) => (
            <div key={pb.event} className="text-right">
              <div className="text-xs text-muted-foreground">{pb.event} PB</div>
              <div className="text-lg font-semibold">{formatSeconds(pb.timingSeconds)}</div>
            </div>
          ))}
          <EditStudentDialog student={student} />
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="lifestyle">Lifestyle</TabsTrigger>
          <TabsTrigger value="coach">Coach</TabsTrigger>
          <TabsTrigger value="corrections">Corrections</TabsTrigger>
          <TabsTrigger value="stroke-lab">StrokeLab</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview"><OverviewTab studentId={id} /></TabsContent>
        <TabsContent value="performance"><PerformanceTab studentId={id} mainEvents={student.mainEvents} /></TabsContent>
        <TabsContent value="lifestyle"><LifestyleTab studentId={id} /></TabsContent>
        <TabsContent value="coach"><CoachTab studentId={id} /></TabsContent>
        <TabsContent value="corrections"><CorrectionsTab studentId={id} /></TabsContent>
        <TabsContent value="stroke-lab"><StrokeLabTab studentId={id} /></TabsContent>
        <TabsContent value="history"><HistoryTab studentId={id} /></TabsContent>
      </Tabs>
    </div>
  );
}
