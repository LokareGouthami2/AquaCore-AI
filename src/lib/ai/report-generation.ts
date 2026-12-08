/**
 * Monthly report drafting. Pulls one calendar month of a student's data
 * (performance, physical/mental load, sleep, attendance, effort, coach
 * observations, corrections, competition results, StrokeLab findings, AI
 * insights) and asks Claude to synthesize it into the report sections the
 * parent/student view renders (see (parent)/portal/reports/page.tsx for the
 * shape: summary / performance / lifestyle / coachNotes / corrections /
 * competitions).
 *
 * If ANTHROPIC_API_KEY isn't configured, falls back to a plain templated
 * summary built directly from the same month-scoped data — the report is
 * still real and fully data-grounded, just without AI-authored prose.
 */
import { prisma } from "@/lib/prisma";
import { anthropic, AI_MODEL } from "@/lib/ai/client";
import { formatDate, formatSeconds } from "@/lib/utils";

export interface MonthlyReportContent {
  summary: string;
  performance: string;
  lifestyle: string;
  coachNotes: string;
  corrections: string;
  competitions: string;
}

async function gatherMonthData(studentId: string, month: number, year: number) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const [student, timings, physical, observations, corrections, competitionResults, strokeLabAnalyses, insights] = await Promise.all([
    prisma.student.findUniqueOrThrow({ where: { id: studentId } }),
    prisma.eventTiming.findMany({ where: { studentId, date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
    prisma.physicalRecord.findMany({ where: { studentId, date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
    prisma.coachObservation.findMany({ where: { studentId, date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
    prisma.correction.findMany({ where: { studentId, OR: [{ date: { gte: start, lt: end } }, { resolvedAt: { gte: start, lt: end } }] } }),
    prisma.competitionResult.findMany({ where: { studentId, competition: { date: { gte: start, lt: end } } }, include: { competition: true } }),
    prisma.strokeLabAnalysis.findMany({ where: { video: { studentId, uploadedAt: { gte: start, lt: end } } }, include: { faults: true, video: true } }),
    prisma.aIInsight.findMany({ where: { studentId, generatedAt: { gte: start, lt: end } } }),
  ]);

  return { student, timings, physical, observations, corrections, competitionResults, strokeLabAnalyses, insights, start, end };
}

const REPORT_SYSTEM_PROMPT = `You are drafting a monthly progress report section-set for a swim coach to review and edit before sending to a parent.

Rules:
1. Reason ONLY from the JSON data provided. Never invent numbers, dates, or events.
2. Never assert causation from correlation — describe co-occurring patterns as patterns, not causes.
3. Use non-directive, factual language — this is a draft the coach will edit, not a final verdict.
4. StrokeLab metrics are 2D video pose-estimation estimates, not ground truth.
5. Respond with ONLY a single JSON object with exactly these string keys: summary, performance, lifestyle, coachNotes, corrections, competitions. No markdown, no prose outside the JSON. If a section has no relevant data this month, write a brief honest sentence saying so rather than inventing content.
Keep each section to 2-4 sentences.`;

export async function generateMonthlyReportContent(studentId: string, month: number, year: number): Promise<MonthlyReportContent> {
  const data = await gatherMonthData(studentId, month, year);

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const contextPayload = {
        student: { name: data.student.name, studentCode: data.student.studentCode, batch: data.student.batch },
        period: { month, year },
        eventTimings: data.timings.map((t) => ({ event: t.event, timingSeconds: t.timingSeconds, date: formatDate(t.date), source: t.source })),
        physicalRecords: data.physical.map((p) => ({ date: formatDate(p.date), physicalLoad: p.physicalLoad, mentalLoad: p.mentalLoad, sleepHours: p.sleepHours })),
        observations: data.observations.map((o) => ({ date: formatDate(o.date), effortRating: o.effortRating, disciplineRating: o.disciplineRating, focusRating: o.focusRating, attendance: o.attendance, note: o.note, technicalProblem: o.technicalProblem })),
        corrections: data.corrections.map((c) => ({ description: c.description, status: c.status, date: formatDate(c.date) })),
        competitionResults: data.competitionResults.map((r) => ({ competition: r.competition.name, event: r.event, result: formatSeconds(r.resultSeconds), placement: r.placement, observation: r.raceObservation })),
        strokeLabFindings: data.strokeLabAnalyses.map((a) => ({ event: a.video.event, recoverySymmetryPct: a.recoverySymmetryPct, bodyRollDeg: a.bodyRollDeg, faultCount: a.faults.length })),
        aiInsightsThisMonth: data.insights.map((i) => i.message),
      };

      const response = await anthropic.messages.create({
        model: AI_MODEL,
        max_tokens: 1200,
        system: REPORT_SYSTEM_PROMPT,
        messages: [{ role: "user", content: JSON.stringify(contextPayload, null, 2) }],
      });

      const text = response.content.filter((b): b is Extract<typeof response.content[number], { type: "text" }> => b.type === "text").map((b) => b.text).join("\n");
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.summary) return parsed as MonthlyReportContent;
      }
    } catch (err) {
      console.error("AI report generation failed, falling back to templated report:", err);
    }
  }

  return templatedFallback(data);
}

function templatedFallback(data: Awaited<ReturnType<typeof gatherMonthData>>): MonthlyReportContent {
  const { student, timings, physical, observations, corrections, competitionResults, strokeLabAnalyses } = data;

  const avgLoad = physical.length ? physical.reduce((s, p) => s + (p.physicalLoad ?? 0), 0) / physical.length : null;
  const avgSleep = physical.length ? physical.reduce((s, p) => s + (p.sleepHours ?? 0), 0) / physical.length : null;
  const attendanceRows = observations.filter((o) => o.attendance != null);
  const attendanceRate = attendanceRows.length ? Math.round((attendanceRows.filter((o) => o.attendance).length / attendanceRows.length) * 100) : null;

  const byEvent = new Map<string, typeof timings>();
  for (const t of timings) byEvent.set(t.event, [...(byEvent.get(t.event) ?? []), t]);
  const performanceLines = Array.from(byEvent.entries()).map(([event, ts]) => {
    const first = ts[0], last = ts[ts.length - 1];
    return ts.length > 1
      ? `${event}: ${formatSeconds(first.timingSeconds)} → ${formatSeconds(last.timingSeconds)} across ${ts.length} recorded swims.`
      : `${event}: ${formatSeconds(first.timingSeconds)} (1 recorded swim).`;
  });

  const resolvedThisMonth = corrections.filter((c) => c.status === "RESOLVED");
  const openCount = corrections.filter((c) => c.status === "OPEN").length;

  return {
    summary: `${student.name} had ${timings.length} recorded timing(s), ${observations.length} coach observation(s)${attendanceRate != null ? `, and ${attendanceRate}% attendance` : ""} this month. This is a data summary — no AI narrative was generated (ANTHROPIC_API_KEY not configured).`,
    performance: performanceLines.length ? performanceLines.join(" ") : "No event timings recorded this month.",
    lifestyle: avgLoad != null || avgSleep != null
      ? `Average physical load ${avgLoad != null ? avgLoad.toFixed(1) : "—"}/10, average sleep ${avgSleep != null ? avgSleep.toFixed(1) : "—"}h across ${physical.length} logged day(s).`
      : "No physical/lifestyle records this month.",
    coachNotes: observations.length
      ? `${observations.length} observation(s) logged. Technical notes: ${observations.filter((o) => o.technicalProblem).map((o) => o.technicalProblem).join("; ") || "none flagged"}.`
      : "No coach observations logged this month.",
    corrections: `${resolvedThisMonth.length} correction(s) resolved this month; ${openCount} remain open.` + (strokeLabAnalyses.length ? ` ${strokeLabAnalyses.length} StrokeLab analysis run this month.` : ""),
    competitions: competitionResults.length
      ? competitionResults.map((r) => `${r.competition.name} — ${r.event}: ${formatSeconds(r.resultSeconds)}${r.placement ? `, placed ${r.placement}` : ""}.`).join(" ")
      : "No competitions this month.",
  };
}
