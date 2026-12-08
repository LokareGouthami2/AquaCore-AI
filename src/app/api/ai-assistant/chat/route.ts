import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { anthropic, AI_MODEL } from "@/lib/ai/client";
import { COACH_ASSISTANT_SYSTEM_PROMPT } from "@/lib/ai/system-prompt";
import { assembleAthleteContext, assembleRosterSummary } from "@/lib/ai/context";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ChatBody {
  studentId?: string | null;
  message: string;
  history?: { role: "user" | "assistant"; content: string }[];
}

export async function POST(request: Request) {
  try {
    await requireCoachApi(); // AI Coach Assistant is coach-only per the permission matrix

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY is not configured on the server. Add it to .env to enable the AI Coach Assistant." },
        { status: 503 },
      );
    }

    const body = (await request.json()) as ChatBody;
    if (!body.message?.trim()) {
      return NextResponse.json({ error: "message is required." }, { status: 400 });
    }

    const context = body.studentId
      ? { scope: "single_athlete", data: await assembleAthleteContext(body.studentId) }
      : { scope: "all_athletes", data: await assembleRosterSummary() };

    if (body.studentId && !context.data) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const contextMessage = `Context (scope: ${context.scope}):\n${JSON.stringify(context.data, null, 2)}`;

    const history = (body.history ?? []).slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const response = await anthropic.messages.create({
      model: AI_MODEL,
      max_tokens: 1536,
      system: COACH_ASSISTANT_SYSTEM_PROMPT,
      output_config: { effort: "medium" },
      messages: [
        { role: "user", content: contextMessage },
        { role: "assistant", content: "Understood — I have the data. What would you like to know?" },
        ...history,
        { role: "user", content: body.message },
      ],
    });

    const text = response.content
      .filter((b): b is Extract<typeof response.content[number], { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "The assistant declined to answer that request." }, { status: 200, statusText: "refusal" });
    }

    return NextResponse.json({ reply: text || "(No response text returned.)" });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    console.error("AI assistant error:", err);
    return NextResponse.json({ error: "The AI Coach Assistant failed to respond. Check server logs." }, { status: 500 });
  }
}
