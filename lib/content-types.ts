export type ImageFit = "cover" | "contain" | "fill";

export type ImageAdjustments = {
  /** Width percentage relative to frame (50–200, default 100) */
  width: number;
  /** Height percentage relative to frame (50–200, default 100) */
  height: number;
  /** Zoom multiplier (0.5–3, default 1) */
  scale: number;
  /** Horizontal object-position percentage (0–100, default 50) */
  posX: number;
  /** Vertical object-position percentage (0–100, default 50) */
  posY: number;
  /** Horizontal nudge in pixels (-200 to 200, default 0) */
  offsetX: number;
  /** Vertical nudge in pixels (-200 to 200, default 0) */
  offsetY: number;
  /** Display fit mode */
  fit: ImageFit;
};

export const DEFAULT_IMAGE_ADJUSTMENTS: ImageAdjustments = {
  width: 100,
  height: 100,
  scale: 1,
  posX: 50,
  posY: 50,
  offsetX: 0,
  offsetY: 0,
  fit: "cover",
};

export const DEFAULT_BOUQUET_ADJUSTMENTS: ImageAdjustments = {
  ...DEFAULT_IMAGE_ADJUSTMENTS,
  posY: 45,
};

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeImageAdjustments(
  raw: unknown,
  defaults: ImageAdjustments = DEFAULT_IMAGE_ADJUSTMENTS
): ImageAdjustments {
  if (!raw || typeof raw !== "object") return { ...defaults };
  const r = raw as Partial<ImageAdjustments>;
  const fit: ImageFit =
    r.fit === "contain" || r.fit === "fill" || r.fit === "cover" ? r.fit : defaults.fit;
  return {
    width: Math.round(clampNum(r.width, 50, 200, defaults.width)),
    height: Math.round(clampNum(r.height, 50, 200, defaults.height)),
    scale: Math.round(clampNum(r.scale, 0.5, 3, defaults.scale) * 100) / 100,
    posX: Math.round(clampNum(r.posX, 0, 100, defaults.posX)),
    posY: Math.round(clampNum(r.posY, 0, 100, defaults.posY)),
    offsetX: Math.round(clampNum(r.offsetX, -200, 200, defaults.offsetX)),
    offsetY: Math.round(clampNum(r.offsetY, -200, 200, defaults.offsetY)),
    fit,
  };
}

export function getImageStyle(
  adj?: Partial<ImageAdjustments>,
  defaults: ImageAdjustments = DEFAULT_IMAGE_ADJUSTMENTS
): {
  width: string;
  height: string;
  objectFit: ImageFit;
  objectPosition: string;
  transform: string;
  transformOrigin: string;
} {
  const a = sanitizeImageAdjustments(adj, defaults);
  return {
    width: `${a.width}%`,
    height: `${a.height}%`,
    objectFit: a.fit,
    objectPosition: `${a.posX}% ${a.posY}%`,
    transform: `translate(${a.offsetX}px, ${a.offsetY}px) scale(${a.scale})`,
    transformOrigin: `${a.posX}% ${a.posY}%`,
  };
}

export function isDefaultAdjustments(
  adj?: Partial<ImageAdjustments>,
  defaults: ImageAdjustments = DEFAULT_IMAGE_ADJUSTMENTS
): boolean {
  const a = sanitizeImageAdjustments(adj, defaults);
  return (
    a.width === defaults.width &&
    a.height === defaults.height &&
    a.scale === defaults.scale &&
    a.posX === defaults.posX &&
    a.posY === defaults.posY &&
    a.offsetX === defaults.offsetX &&
    a.offsetY === defaults.offsetY &&
    a.fit === defaults.fit
  );
}

export type CalendarContent = {
  heading: string;
  question: string;
  description?: string;
  teaser?: string;
  /** Optional photo inside the calendar card */
  imageUrl?: string;
  imageAdjust?: ImageAdjustments;
  /** Correct month name (server-side only on public site), e.g. "December" */
  correctMonth: string;
  /** Optional exact date in YYYY-MM-DD format, e.g. "2024-08-12" */
  exactDate: string;
  hint: string;
  successMessage: string;
  incorrectMessage: string;
  buttonText: string;
  inputPlaceholder: string;
};

export type NoteContent = {
  heading: string;
  closedTitle: string;
  closedSubtitle: string;
  envelopeButtonText: string;
  openButtonText: string;
  /** Optional photo displayed inside the opened personal note */
  imageUrl?: string;
  imageAdjust?: ImageAdjustments;
  paragraphs: string[];
  closingMessage: string;
};

export type GalleryItem = {
  id: string;
  name: string;
  /** Primary photograph shown on the opened card and All Photos grid */
  imageUrl: string;
  /** Independent resize/zoom/position/crop settings for the bouquet photograph */
  imageAdjust?: ImageAdjustments;
  /** Optional secondary thumbnail shown inside the All Photos lightbox */
  memoryUrl?: string;
  /** Independent resize/zoom/position/crop settings for the secondary memory thumbnail */
  memoryAdjust?: ImageAdjustments;
  /** Short personalised description or memory */
  description: string;
  /** Optional slide theme index (0–5) for the WebGL2 bouquet visual */
  styleIndex?: number;
};

export type GalleryContent = {
  heading: string;
  allPhotosButtonText: string;
  playSongButtonText: string;
  items: GalleryItem[];
};

export type MusicSectionContent = {
  heading: string;
  type: "spotify" | "audio";
  spotifyUrl: string;
  audioUrl: string;
  title: string;
  artist: string;
  clipStart: string;
  clipEnd: string;
  description: string;
  playButtonText: string;
};

export type ThemeContent = {
  /** Leave empty to preserve the original looping greenhouse video & poster */
  backgroundImageUrl: string;
  backgroundImageAdjust?: ImageAdjustments;
  backgroundColor: string;
  primaryColor: string;
  accentColor: string;
  paperColor: string;
  textColor: string;
  calendarBg: string;
  noteBg: string;
  galleryBg: string;
  songBg: string;
};

export type SiteSettings = {
  siteTitle: string;
  friendName: string;
};

export type SiteContent = {
  settings: SiteSettings;
  calendar: CalendarContent;
  note: NoteContent;
  gallery: GalleryContent;
  music: MusicSectionContent;
  theme: ThemeContent;
  updatedAt: string;
};

/** Safe subset exposed to the public website (correctMonth is validated server-side). */
export type PublicCalendarContent = Omit<CalendarContent, "correctMonth" | "exactDate"> & {
  displayYear: number;
  displayMonth: number;
  displayDay: number;
  hasExactDate: boolean;
};

export type PublicSiteContent = Omit<SiteContent, "calendar"> & {
  calendar: PublicCalendarContent;
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function normalizeMonthInput(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLowerCase();
}

export function resolveMonthNumber(name: string): number {
  const norm = normalizeMonthInput(name);
  const idx = MONTH_NAMES.findIndex((m) => m.toLowerCase() === norm);
  return idx >= 0 ? idx + 1 : 0;
}

export function parseDateParts(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null;
  return { year, month, day };
}

export function isSafeMediaUrl(url: string, allowEmpty = true): boolean {
  const raw = url.trim();
  if (!raw) return allowEmpty;
  if (raw.startsWith("/") && !raw.startsWith("//")) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const OPTIMIZED_REMOTE_HOSTS = new Set([
  "images.higgs.ai",
  "d8j0ntlcm91z4.cloudfront.net",
]);

/**
 * Returns true when Next.js Image Optimization should be bypassed so custom/unknown
 * external hosts or dynamic API upload routes never fail with 400/unconfigured host errors.
 */
export function shouldBypassImageOptimizer(url: string): boolean {
  const raw = url.trim();
  if (!raw) return true;
  if (raw.startsWith("/api/uploads/")) return true;
  if (raw.startsWith("/") && !raw.startsWith("//")) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return true;
    const host = parsed.hostname.toLowerCase();
    if (OPTIMIZED_REMOTE_HOSTS.has(host)) return false;
    if (host.endsWith(".public.blob.vercel-storage.com")) return false;
    return true;
  } catch {
    return true;
  }
}

export function isSafeHexColor(value: string, allowEmpty = true): boolean {
  const raw = value.trim();
  if (!raw) return allowEmpty;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(raw);
}

export function toPublicContent(content: SiteContent): PublicSiteContent {
  const parsedDate = parseDateParts(content.calendar.exactDate);
  const monthFromName = resolveMonthNumber(content.calendar.correctMonth);
  const displayYear = parsedDate?.year ?? new Date().getFullYear();
  const displayMonth = parsedDate?.month ?? (monthFromName || 8);
  const displayDay = parsedDate?.day ?? 1;

  const { correctMonth: _cm, exactDate: _ed, ...publicCalendarRest } = content.calendar;
  void _cm;
  void _ed;

  return {
    ...content,
    calendar: {
      ...publicCalendarRest,
      displayYear,
      displayMonth,
      displayDay,
      hasExactDate: Boolean(parsedDate),
    },
  };
}
