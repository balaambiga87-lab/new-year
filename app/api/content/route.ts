import { NextResponse } from "next/server";
import { readSiteContent } from "@/lib/content-store";
import { toPublicContent } from "@/lib/content-types";

export const dynamic = "force-dynamic";

export async function GET() {
  const content = await readSiteContent();
  return NextResponse.json(toPublicContent(content), {
    headers: { "Cache-Control": "no-store" },
  });
}
