import { NextResponse } from "next/server";
import { readSiteContent } from "@/lib/content-store";
import { normalizeMonthInput } from "@/lib/content-types";

export const dynamic = "force-dynamic";

/** Silent warmup endpoint so the first real submit responds instantly. */
export async function HEAD() {
  await readSiteContent();
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: Request) {
  let body: { answer?: unknown; date?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawAnswer = typeof body.answer === "string" ? body.answer : "";
  const normalized = normalizeMonthInput(rawAnswer);

  const content = await readSiteContent();
  const expected = normalizeMonthInput(content.calendar.correctMonth);

  if (!normalized) {
    return NextResponse.json({
      correct: false,
      message: "Please type the month first!",
      hint: content.calendar.hint,
    });
  }

  if (normalized === expected) {
    return NextResponse.json({
      correct: true,
      message: content.calendar.successMessage,
    });
  }

  return NextResponse.json({
    correct: false,
    message: content.calendar.incorrectMessage,
    hint: content.calendar.hint,
  });
}
