import { NextResponse } from "next/server";
import { requireCoachApi } from "@/lib/session";
import { ForbiddenError } from "@/lib/permissions";
import { runAlertScan } from "@/lib/ai/alert-scan";

export const runtime = "nodejs";

export async function POST() {
  try {
    await requireCoachApi();
    const result = await runAlertScan();
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    console.error(err);
    return NextResponse.json({ error: "Alert scan failed." }, { status: 500 });
  }
}
