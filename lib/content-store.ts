import fs from "fs/promises";
import path from "path";
import {
  DEFAULT_BOUQUET_ADJUSTMENTS,
  DEFAULT_IMAGE_ADJUSTMENTS,
  isSafeHexColor,
  isSafeMediaUrl,
  parseDateParts,
  resolveMonthNumber,
  sanitizeImageAdjustments,
  type GalleryItem,
  type SiteContent,
} from "./content-types";
import { getDefaultContent } from "./default-content";
import { parseSpotifyTrack, resolveClip, validateAudioUrl } from "./music";

const DATA_DIR = path.join(process.cwd(), "data");
const CONTENT_FILE = path.join(DATA_DIR, "site-content.json");

// In-memory cache avoids repeated OneDrive disk reads on every verify/render call
let contentCache: { content: SiteContent; mtimeMs: number; checkedAt: number } | null = null;
const STAT_CHECK_TTL_MS = 1000;

function str(value: unknown, fallback: string, maxLen = 1000): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function mergeWithDefaults(raw: unknown): SiteContent {
  const defaults = getDefaultContent();
  if (!raw || typeof raw !== "object") return defaults;
  const r = raw as Partial<SiteContent>;

  const rawItems = Array.isArray(r.gallery?.items) ? r.gallery.items : defaults.gallery.items;
  const safeItems: GalleryItem[] = rawItems
    .filter((item): item is GalleryItem => Boolean(item && typeof item === "object"))
    .map((item, idx) => ({
      id: str(item.id, `bouquet-${idx + 1}`, 80) || `bouquet-${idx + 1}`,
      name: str(item.name, `Bouquet ${idx + 1}`, 80),
      imageUrl: isSafeMediaUrl(str(item.imageUrl, "", 2000)) ? str(item.imageUrl, "", 2000) : "",
      imageAdjust: sanitizeImageAdjustments(item.imageAdjust, DEFAULT_BOUQUET_ADJUSTMENTS),
      memoryUrl:
        typeof item.memoryUrl === "string" && isSafeMediaUrl(item.memoryUrl.trim())
          ? item.memoryUrl.trim() || undefined
          : undefined,
      memoryAdjust: sanitizeImageAdjustments(item.memoryAdjust, { ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" }),
      description: str(item.description, "", 400),
      styleIndex:
        typeof item.styleIndex === "number" && Number.isFinite(item.styleIndex)
          ? Math.abs(Math.floor(item.styleIndex)) % 6
          : idx % 6,
    }))
    .filter((item) => item.name.length > 0 && item.imageUrl.length > 0);

  const paragraphs = Array.isArray(r.note?.paragraphs)
    ? r.note.paragraphs.map((p) => (typeof p === "string" ? p.trim().slice(0, 600) : "")).filter(Boolean)
    : defaults.note.paragraphs;

  const musicType = r.music?.type === "audio" ? "audio" : r.music?.type === "spotify" ? "spotify" : defaults.music.type;

  return {
    settings: {
      siteTitle: str(r.settings?.siteTitle, defaults.settings.siteTitle, 120) || defaults.settings.siteTitle,
      friendName: str(r.settings?.friendName, defaults.settings.friendName, 80) || defaults.settings.friendName,
    },
    calendar: {
      heading: str(r.calendar?.heading, defaults.calendar.heading, 180) || defaults.calendar.heading,
      question: str(r.calendar?.question, defaults.calendar.question, 300) || defaults.calendar.question,
      description: str(r.calendar?.description, defaults.calendar.description ?? "", 320),
      teaser: str(r.calendar?.teaser, defaults.calendar.teaser ?? "", 260),
      imageUrl: isSafeMediaUrl(str(r.calendar?.imageUrl, "", 2000)) ? str(r.calendar?.imageUrl, "", 2000) : "",
      imageAdjust: sanitizeImageAdjustments(r.calendar?.imageAdjust, DEFAULT_IMAGE_ADJUSTMENTS),
      correctMonth: str(r.calendar?.correctMonth, defaults.calendar.correctMonth, 32) || defaults.calendar.correctMonth,
      exactDate: str(r.calendar?.exactDate, defaults.calendar.exactDate, 20),
      hint: str(r.calendar?.hint, defaults.calendar.hint, 300),
      successMessage: str(r.calendar?.successMessage, defaults.calendar.successMessage, 240) || defaults.calendar.successMessage,
      incorrectMessage: str(r.calendar?.incorrectMessage, defaults.calendar.incorrectMessage, 240) || defaults.calendar.incorrectMessage,
      buttonText: str(r.calendar?.buttonText, defaults.calendar.buttonText, 80) || defaults.calendar.buttonText,
      inputPlaceholder: str(r.calendar?.inputPlaceholder, defaults.calendar.inputPlaceholder, 120) || defaults.calendar.inputPlaceholder,
    },
    note: {
      heading: str(r.note?.heading, defaults.note.heading, 180) || defaults.note.heading,
      closedTitle: str(r.note?.closedTitle, defaults.note.closedTitle, 120) || defaults.note.closedTitle,
      closedSubtitle: str(r.note?.closedSubtitle, defaults.note.closedSubtitle, 240) || defaults.note.closedSubtitle,
      envelopeButtonText: str(r.note?.envelopeButtonText, defaults.note.envelopeButtonText, 80) || defaults.note.envelopeButtonText,
      openButtonText: str(r.note?.openButtonText, defaults.note.openButtonText, 80) || defaults.note.openButtonText,
      imageUrl: isSafeMediaUrl(str(r.note?.imageUrl, "", 2000)) ? str(r.note?.imageUrl, "", 2000) : "",
      imageAdjust: sanitizeImageAdjustments(r.note?.imageAdjust, DEFAULT_IMAGE_ADJUSTMENTS),
      paragraphs: paragraphs.length > 0 ? paragraphs : defaults.note.paragraphs,
      closingMessage: str(r.note?.closingMessage, defaults.note.closingMessage, 240),
    },
    gallery: {
      heading: str(r.gallery?.heading, defaults.gallery.heading, 160) || defaults.gallery.heading,
      allPhotosButtonText: str(r.gallery?.allPhotosButtonText, defaults.gallery.allPhotosButtonText, 80) || defaults.gallery.allPhotosButtonText,
      playSongButtonText: str(r.gallery?.playSongButtonText, defaults.gallery.playSongButtonText, 80) || defaults.gallery.playSongButtonText,
      items: safeItems.length > 0 ? safeItems : defaults.gallery.items,
    },
    music: {
      heading: str(r.music?.heading, defaults.music.heading, 180) || defaults.music.heading,
      type: musicType,
      spotifyUrl: str(r.music?.spotifyUrl, defaults.music.spotifyUrl, 500),
      audioUrl: str(r.music?.audioUrl, defaults.music.audioUrl, 500),
      title: str(r.music?.title, defaults.music.title, 120),
      artist: str(r.music?.artist, defaults.music.artist, 120),
      clipStart: str(r.music?.clipStart, defaults.music.clipStart, 20),
      clipEnd: str(r.music?.clipEnd, defaults.music.clipEnd, 20),
      description: str(r.music?.description, defaults.music.description, 400),
      playButtonText: str(r.music?.playButtonText, defaults.music.playButtonText, 80) || defaults.music.playButtonText,
    },
    theme: {
      backgroundImageUrl: isSafeMediaUrl(str(r.theme?.backgroundImageUrl, "", 2000))
        ? str(r.theme?.backgroundImageUrl, "", 2000)
        : "",
      backgroundImageAdjust: sanitizeImageAdjustments(r.theme?.backgroundImageAdjust, DEFAULT_IMAGE_ADJUSTMENTS),
      backgroundColor: isSafeHexColor(str(r.theme?.backgroundColor, defaults.theme.backgroundColor, 20), false)
        ? str(r.theme?.backgroundColor, defaults.theme.backgroundColor, 20)
        : defaults.theme.backgroundColor,
      primaryColor: isSafeHexColor(str(r.theme?.primaryColor, defaults.theme.primaryColor, 20), false)
        ? str(r.theme?.primaryColor, defaults.theme.primaryColor, 20)
        : defaults.theme.primaryColor,
      accentColor: isSafeHexColor(str(r.theme?.accentColor, defaults.theme.accentColor, 20), false)
        ? str(r.theme?.accentColor, defaults.theme.accentColor, 20)
        : defaults.theme.accentColor,
      paperColor: isSafeHexColor(str(r.theme?.paperColor, defaults.theme.paperColor, 20), false)
        ? str(r.theme?.paperColor, defaults.theme.paperColor, 20)
        : defaults.theme.paperColor,
      textColor: isSafeHexColor(str(r.theme?.textColor, defaults.theme.textColor, 20), false)
        ? str(r.theme?.textColor, defaults.theme.textColor, 20)
        : defaults.theme.textColor,
      calendarBg: isSafeHexColor(str(r.theme?.calendarBg, "", 20)) ? str(r.theme?.calendarBg, "", 20) : "",
      noteBg: isSafeHexColor(str(r.theme?.noteBg, "", 20)) ? str(r.theme?.noteBg, "", 20) : "",
      galleryBg: isSafeHexColor(str(r.theme?.galleryBg, "", 20)) ? str(r.theme?.galleryBg, "", 20) : "",
      songBg: isSafeHexColor(str(r.theme?.songBg, "", 20)) ? str(r.theme?.songBg, "", 20) : "",
    },
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : defaults.updatedAt,
  };
}

export function validateSiteContent(content: SiteContent): string[] {
  const errors: string[] = [];

  if (!content.settings.siteTitle.trim()) errors.push("Website title is required.");
  if (!content.settings.friendName.trim()) errors.push("Friend's name is required.");

  if (!content.calendar.heading.trim()) errors.push("Calendar heading is required.");
  if (!content.calendar.question.trim()) errors.push("Calendar question is required.");
  if (!resolveMonthNumber(content.calendar.correctMonth)) {
    errors.push("Correct month must be a valid month name (e.g. January–December).");
  }
  if (content.calendar.exactDate.trim() && !parseDateParts(content.calendar.exactDate)) {
    errors.push("Optional exact date must be a valid YYYY-MM-DD date.");
  }

  if (!content.note.heading.trim()) errors.push("Note heading is required.");
  if (!content.note.paragraphs.some((p) => p.trim())) errors.push("Add at least one paragraph to the personal note.");

  if (content.gallery.items.length < 1) {
    errors.push("Keep at least one bouquet photograph in the gallery.");
  }
  content.gallery.items.forEach((item, i) => {
    if (!item.name.trim()) errors.push(`Bouquet #${i + 1} needs a name.`);
    if (!isSafeMediaUrl(item.imageUrl, false)) {
      errors.push(`Bouquet #${i + 1} needs a valid image URL or uploaded file.`);
    }
    if (item.memoryUrl && !isSafeMediaUrl(item.memoryUrl, true)) {
      errors.push(`Bouquet #${i + 1} has an invalid secondary photo URL.`);
    }
  });

  if (content.music.type === "spotify" && content.music.spotifyUrl.trim()) {
    const parsed = parseSpotifyTrack(content.music.spotifyUrl);
    if (!parsed.ok) errors.push(parsed.error);
  }
  if (content.music.type === "audio" && content.music.audioUrl.trim()) {
    const val = validateAudioUrl(content.music.audioUrl);
    if (!val.ok) errors.push(val.error);
  }
  if (content.music.clipStart.trim()) {
    const clip = resolveClip({
      start: content.music.clipStart.trim(),
      ...(content.music.clipEnd.trim() ? { end: content.music.clipEnd.trim() } : {}),
    });
    if (!clip.ok) errors.push(clip.error);
  }

  if (!isSafeMediaUrl(content.theme.backgroundImageUrl, true)) {
    errors.push("Background image URL must start with /, https://, or http://.");
  }
  const colorFields: [string, string, boolean][] = [
    ["Background color", content.theme.backgroundColor, false],
    ["Primary color", content.theme.primaryColor, false],
    ["Accent color", content.theme.accentColor, false],
    ["Paper color", content.theme.paperColor, false],
    ["Text color", content.theme.textColor, false],
    ["Calendar section color", content.theme.calendarBg, true],
    ["Note section color", content.theme.noteBg, true],
    ["Gallery section color", content.theme.galleryBg, true],
    ["Music section color", content.theme.songBg, true],
  ];
  for (const [label, val, allowEmpty] of colorFields) {
    if (!isSafeHexColor(val, allowEmpty)) {
      errors.push(`${label} must be a valid hex color (e.g. #ffd84d).`);
    }
  }

  return errors;
}

export async function readSiteContent(): Promise<SiteContent> {
  const now = Date.now();
  if (contentCache && now - contentCache.checkedAt < STAT_CHECK_TTL_MS) {
    return contentCache.content;
  }
  try {
    const stat = await fs.stat(CONTENT_FILE);
    if (contentCache && stat.mtimeMs === contentCache.mtimeMs) {
      contentCache.checkedAt = now;
      return contentCache.content;
    }
    const text = await fs.readFile(CONTENT_FILE, "utf8");
    const parsed = JSON.parse(text);
    const merged = mergeWithDefaults(parsed);
    contentCache = { content: merged, mtimeMs: stat.mtimeMs, checkedAt: now };
    return merged;
  } catch {
    const defaults = getDefaultContent();
    contentCache = { content: defaults, mtimeMs: -1, checkedAt: now };
    return defaults;
  }
}

export async function writeSiteContent(input: unknown): Promise<{ ok: true; content: SiteContent } | { ok: false; errors: string[] }> {
  const merged = mergeWithDefaults(input);
  const errors = validateSiteContent(merged);
  if (errors.length > 0) return { ok: false, errors };

  const saved: SiteContent = {
    ...merged,
    updatedAt: new Date().toISOString(),
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${CONTENT_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(saved, null, 2), "utf8");
  await fs.rename(tmpFile, CONTENT_FILE);
  try {
    const stat = await fs.stat(CONTENT_FILE);
    contentCache = { content: saved, mtimeMs: stat.mtimeMs, checkedAt: Date.now() };
  } catch {
    contentCache = null;
  }
  return { ok: true, content: saved };
}

export async function resetSiteContent(): Promise<SiteContent> {
  const defaults = getDefaultContent();
  const saved: SiteContent = { ...defaults, updatedAt: new Date().toISOString() };
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${CONTENT_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(saved, null, 2), "utf8");
  await fs.rename(tmpFile, CONTENT_FILE);
  try {
    const stat = await fs.stat(CONTENT_FILE);
    contentCache = { content: saved, mtimeMs: stat.mtimeMs, checkedAt: Date.now() };
  } catch {
    contentCache = null;
  }
  return saved;
}
