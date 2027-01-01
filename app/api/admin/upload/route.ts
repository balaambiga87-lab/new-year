import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_EXTENSIONS: Record<string, { kind: "image" | "audio"; mimes: string[] }> = {
  png: { kind: "image", mimes: ["image/png"] },
  jpg: { kind: "image", mimes: ["image/jpeg", "image/jpg"] },
  jpeg: { kind: "image", mimes: ["image/jpeg", "image/jpg"] },
  webp: { kind: "image", mimes: ["image/webp"] },
  gif: { kind: "image", mimes: ["image/gif"] },
  mp3: { kind: "audio", mimes: ["audio/mpeg", "audio/mp3"] },
  wav: { kind: "audio", mimes: ["audio/wav", "audio/x-wav", "audio/wave"] },
  ogg: { kind: "audio", mimes: ["audio/ogg", "application/ogg"] },
  m4a: { kind: "audio", mimes: ["audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac"] },
};

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const expectedKind = formData.get("kind");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const rule = ALLOWED_EXTENSIONS[ext];
  if (!rule) {
    return NextResponse.json(
      { error: "Unsupported file type. Use PNG/JPG/WEBP/GIF for images or MP3/WAV/OGG/M4A for audio." },
      { status: 400 }
    );
  }
  if (expectedKind === "image" && rule.kind !== "image") {
    return NextResponse.json({ error: "Please upload an image file (PNG, JPG, WEBP, or GIF)." }, { status: 400 });
  }
  if (expectedKind === "audio" && rule.kind !== "audio") {
    return NextResponse.json({ error: "Please upload an audio file (MP3, WAV, OGG, or M4A)." }, { status: 400 });
  }
  if (file.type && !rule.mimes.includes(file.type.toLowerCase())) {
    return NextResponse.json({ error: `Unexpected MIME type (${file.type}) for .${ext}.` }, { status: 400 });
  }

  const limit = rule.kind === "audio" ? MAX_AUDIO_BYTES : MAX_IMAGE_BYTES;
  if (file.size === 0 || file.size > limit) {
    return NextResponse.json(
      { error: `File must be between 1 byte and ${rule.kind === "audio" ? "25 MB" : "8 MB"}.` },
      { status: 400 }
    );
  }

  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}.${ext}`;
    const target = path.join(UPLOAD_DIR, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(target, buffer);

    return NextResponse.json({
      ok: true,
      url: `/api/uploads/${filename}`,
      kind: rule.kind,
      filename,
      size: file.size,
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (process.env.VERCEL === "1" || code === "EROFS" || code === "EACCES") {
      return NextResponse.json(
        {
          error:
            "Local filesystem uploads are read-only on Vercel. Connect persistent cloud storage (e.g. Vercel Blob) or paste a hosted https:// image URL instead.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Failed to store uploaded file." }, { status: 500 });
  }
}
