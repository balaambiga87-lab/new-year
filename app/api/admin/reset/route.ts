import { NextResponse } from "next/server";
import { resetSiteContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

export async function POST() {
  const content = await resetSiteContent();
  return NextResponse.json({ ok: true, content });
}
