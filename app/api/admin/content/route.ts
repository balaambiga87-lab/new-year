import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { readSiteContent, writeSiteContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const content = await readSiteContent();
  return NextResponse.json(content, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    const result = await writeSiteContent(body);
    if (!result.ok) {
      return NextResponse.json({ error: result.errors[0] || "Validation failed.", errors: result.errors }, { status: 400 });
    }
    return NextResponse.json({ ok: true, content: result.content });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (process.env.VERCEL === "1" || code === "EROFS" || code === "EACCES") {
      return NextResponse.json(
        {
          error:
            "Vercel serverless filesystem is read-only, so runtime edits cannot persist to data/site-content.json without a database (e.g. Vercel KV / Postgres).",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Could not save content." }, { status: 500 });
  }
}
