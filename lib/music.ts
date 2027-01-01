export type ClipConfig = {
  /** Start time in seconds (e.g. 100) or timestamp string (e.g. "1:40" or "0:01:40") */
  start: number | string;
  /** Optional end time in seconds (e.g. 130) or timestamp string (e.g. "2:10") */
  end?: number | string;
};

export type ResolvedClip = {
  start: number;
  end?: number;
  label: string;
};

export type SpotifyMusicConfig = {
  type: "spotify";
  /** Full Spotify track URL (supports intl links & query params) or spotify:track:ID URI */
  spotifyUrl: string;
  /** Optional custom title shown above the player */
  title?: string;
  /** Optional clip range (e.g. { start: "1:40", end: "2:10" }) */
  clip?: ClipConfig;
  /** Optional custom message (falls back to personal.songMessage) */
  message?: string;
};

export type AudioMusicConfig = {
  type: "audio";
  /** Local path under public/ (e.g. "/music/my-song.mp3") or external https:// audio URL */
  audioUrl: string;
  /** Song title shown on the player */
  title: string;
  /** Optional artist label shown under the title */
  artist?: string;
  /** Optional clip range (e.g. { start: "1:40", end: "2:10" }) */
  clip?: ClipConfig;
  /** Optional custom message (falls back to personal.songMessage) */
  message?: string;
};

export type MusicConfig = SpotifyMusicConfig | AudioMusicConfig;

export type SpotifyParseResult =
  | { ok: true; trackId: string; embedUrl: string; uri: string }
  | { ok: false; error: string };

export type AudioValidationResult =
  | { ok: true; src: string; mimeType?: string; extension?: string }
  | { ok: false; error: string };

const SPOTIFY_TRACK_ID_RE = /^[A-Za-z0-9]{22}$/;
const SUPPORTED_AUDIO_MIME: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
};

/**
 * Extracts and validates a Spotify track ID from:
 * - https://open.spotify.com/track/TRACK_ID (with or without query params / intl-xx prefix)
 * - https://open.spotify.com/embed/track/TRACK_ID
 * - spotify:track:TRACK_ID
 */
export function parseSpotifyTrack(input: string): SpotifyParseResult {
  const raw = input.trim();
  if (!raw) {
    return {
      ok: false,
      error: "No Spotify link provided yet. Paste a track URL or spotify:track:ID URI in config/personal.ts.",
    };
  }

  // Case 1: Spotify URI (spotify:track:TRACK_ID)
  if (raw.toLowerCase().startsWith("spotify:")) {
    const parts = raw.split(":");
    const kind = parts[1]?.toLowerCase();
    const id = parts[2]?.trim() ?? "";

    if (kind !== "track") {
      return {
        ok: false,
        error: `That looks like a Spotify ${kind || "item"} URI. Please use a track URI (spotify:track:...).`,
      };
    }
    if (!SPOTIFY_TRACK_ID_RE.test(id)) {
      return {
        ok: false,
        error: "That Spotify track URI has an invalid track ID. Double-check the copied URI.",
      };
    }
    return {
      ok: true,
      trackId: id,
      embedUrl: `https://open.spotify.com/embed/track/${id}?utm_source=generator`,
      uri: `spotify:track:${id}`,
    };
  }

  // Case 2: HTTP(S) URL
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return {
      ok: false,
      error: "That doesn't look like a valid Spotify URL or URI. Paste a link from Share > Copy Song Link.",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      ok: false,
      error: "Spotify links must start with https:// or spotify:track:.",
    };
  }

  if (parsed.hostname.toLowerCase() !== "open.spotify.com") {
    return {
      ok: false,
      error: "Only open.spotify.com track links or spotify:track: URIs are supported.",
    };
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  // Strip optional "embed" and "intl-xx" path prefixes
  let idx = 0;
  if (segments[idx]?.toLowerCase() === "embed") idx += 1;
  if (segments[idx]?.toLowerCase().startsWith("intl-")) idx += 1;

  const kind = segments[idx]?.toLowerCase();
  const id = segments[idx + 1] ?? "";

  if (kind && kind !== "track") {
    return {
      ok: false,
      error: `That looks like a Spotify ${kind} link. Please paste a single track link (/track/...).`,
    };
  }

  if (kind !== "track" || !SPOTIFY_TRACK_ID_RE.test(id)) {
    return {
      ok: false,
      error: "Couldn't find a valid Spotify track ID in that link. Copy the track link again from Spotify.",
    };
  }

  return {
    ok: true,
    trackId: id,
    embedUrl: `https://open.spotify.com/embed/track/${id}?utm_source=generator`,
    uri: `spotify:track:${id}`,
  };
}

/**
 * Validates a local public path (e.g. "/music/song.mp3") or external HTTP(S) audio URL.
 */
export function validateAudioUrl(input: string): AudioValidationResult {
  const raw = input.trim();
  if (!raw) {
    return {
      ok: false,
      error: "No audio file path set yet. Add a file to public/music/ and set audioUrl in config/personal.ts.",
    };
  }

  const isLocal = raw.startsWith("/") && !raw.startsWith("//");
  if (!isLocal) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return {
          ok: false,
          error: "Audio URLs must start with /, https://, or http://.",
        };
      }
    } catch {
      return {
        ok: false,
        error: "Audio path must start with / (like /music/my-song.mp3) or be a full https:// URL.",
      };
    }
  }

  // Extract extension ignoring query string / hash
  const cleanPath = raw.split(/[?#]/)[0] ?? raw;
  const lastDot = cleanPath.lastIndexOf(".");
  const ext = lastDot > cleanPath.lastIndexOf("/") ? cleanPath.slice(lastDot + 1).toLowerCase() : "";

  if (ext && !(ext in SUPPORTED_AUDIO_MIME)) {
    return {
      ok: false,
      error: `".${ext}" isn't a supported audio format. Use MP3, WAV, OGG, or M4A.`,
    };
  }

  return {
    ok: true,
    src: raw,
    extension: ext || undefined,
    mimeType: ext ? SUPPORTED_AUDIO_MIME[ext] : undefined,
  };
}

/** Formats seconds as m:ss (or h:mm:ss for long tracks). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

/** Parses seconds (number) or "m:ss" / "h:mm:ss" string into seconds. */
export function parseTimeToSeconds(value: number | string): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  const raw = value.trim();
  if (!raw) return null;

  // Plain numeric string (e.g. "100" or "100.5")
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  // Colon timestamp (m:ss or h:mm:ss)
  const parts = raw.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.every((p) => /^\d+$/.test(p))) return null;

  const nums = parts.map(Number);
  if (nums.length === 2) {
    const [mins, secs] = nums;
    if (secs >= 60) return null;
    return mins * 60 + secs;
  }
  const [hrs, mins, secs] = nums;
  if (mins >= 60 || secs >= 60) return null;
  return hrs * 3600 + mins * 60 + secs;
}

/** Validates and resolves an optional clip range. */
export function resolveClip(
  clip?: ClipConfig,
): { ok: true; clip: ResolvedClip | null } | { ok: false; error: string } {
  if (!clip) return { ok: true, clip: null };

  const start = parseTimeToSeconds(clip.start);
  if (start === null) {
    return {
      ok: false,
      error: `Invalid clip start time "${String(clip.start)}". Use seconds (100) or "m:ss" ("1:40").`,
    };
  }

  if (clip.end === undefined) {
    return {
      ok: true,
      clip: { start, label: `from ${formatTime(start)}` },
    };
  }

  const end = parseTimeToSeconds(clip.end);
  if (end === null) {
    return {
      ok: false,
      error: `Invalid clip end time "${String(clip.end)}". Use seconds (130) or "m:ss" ("2:10").`,
    };
  }
  if (end <= start) {
    return {
      ok: false,
      error: `Clip end (${formatTime(end)}) must be after clip start (${formatTime(start)}).`,
    };
  }

  return {
    ok: true,
    clip: { start, end, label: `${formatTime(start)}–${formatTime(end)}` },
  };
}
