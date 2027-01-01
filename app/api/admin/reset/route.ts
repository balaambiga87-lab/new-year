import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { resetSiteContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const content = await resetSiteContent();
  return NextResponse.json({ ok: true, content });
}
