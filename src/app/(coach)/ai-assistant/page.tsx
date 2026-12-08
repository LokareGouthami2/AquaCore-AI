import { prisma } from "@/lib/prisma";
import { AssistantChat } from "./assistant-chat";

export const dynamic = "force-dynamic";

export default async function AIAssistantPage() {
  const students = await prisma.student.findMany({
    where: { active: true },
    select: { id: true, name: true, studentCode: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">AI Coach Assistant</h2>
        <p className="text-sm text-muted-foreground">
          Grounded in real athlete data. Correlation is always framed as correlation, never causation — the coach makes the final call.
        </p>
      </div>
      <AssistantChat students={students} />
    </div>
  );
}
