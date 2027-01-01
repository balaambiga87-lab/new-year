"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Loader2,
  Music,
  Music2,
  Music3,
  Pause,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { personal } from "@/config/personal";
import type { MusicSectionContent } from "@/lib/content-types";
import {
  formatTime,
  parseSpotifyTrack,
  resolveClip,
  validateAudioUrl,
  type AudioMusicConfig,
  type MusicConfig,
  type SpotifyMusicConfig,
} from "@/lib/music";

// ---------- Minimal Spotify Embed Iframe API typings ----------

type SpotifyPlaybackEvent = {
  data: {
    isPaused: boolean;
    isBuffering: boolean;
    position: number;
    duration: number;
  };
};

type SpotifyEmbedController = {
  togglePlay: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  destroy: () => void;
  addListener: (event: string, cb: (e: SpotifyPlaybackEvent) => void) => void;
};

type SpotifyIFrameAPI = {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number; startAt?: number },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (IFrameAPI: SpotifyIFrameAPI) => void;
    __spotifyIFrameAPI?: SpotifyIFrameAPI;
  }
}

let spotifyApiPromise: Promise<SpotifyIFrameAPI> | null = null;

function loadSpotifyIFrameAPI(): Promise<SpotifyIFrameAPI> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser only"));
  }
  if (window.__spotifyIFrameAPI) {
    return Promise.resolve(window.__spotifyIFrameAPI);
  }
  if (spotifyApiPromise) return spotifyApiPromise;

  spotifyApiPromise = new Promise<SpotifyIFrameAPI>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      spotifyApiPromise = null;
      reject(new Error("Spotify Iframe API timed out"));
    }, 5000);

    const prevReady = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      window.clearTimeout(timeout);
      window.__spotifyIFrameAPI = IFrameAPI;
      prevReady?.(IFrameAPI);
      resolve(IFrameAPI);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://open.spotify.com/embed/iframe-api/v1"]',
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        spotifyApiPromise = null;
        reject(new Error("Failed to load Spotify Iframe API"));
      };
      document.head.appendChild(script);
    }
  });

  return spotifyApiPromise;
}

// ---------- Shared decorative vinyl + floating notes ----------

function VinylRecord({
  label,
  isPlaying,
}: {
  label: string;
  isPlaying: boolean;
}) {
  const notes = [
    { Icon: Music, className: "-right-8 top-4 text-tomato", delay: 0, dx: 8 },
    { Icon: Music2, className: "-left-8 top-12 text-cobalt", delay: 0.7, dx: -10 },
    { Icon: Music3, className: "-right-6 bottom-10 text-butter", delay: 1.35, dx: 12 },
  ];

  return (
    <div className="pointer-events-none relative flex select-none items-center justify-center py-2">
      {/* Rotating vinyl record — CSS animation-play-state pauses cleanly at its exact angle */}
      <div
        className={`vinyl-disc relative grid h-56 w-56 place-items-center rounded-full border-2 border-ink shadow-2xl sm:h-64 sm:w-64 ${
          isPlaying ? "is-playing" : ""
        }`}
        style={{
          background:
            "conic-gradient(from 0deg, #161616, #2d2d2d 12%, #111 25%, #2a2a2a 38%, #111 50%, #2d2d2d 62%, #111 75%, #2a2a2a 88%, #161616)",
        }}
      >
        <div
          className="absolute inset-2 rounded-full opacity-70"
          style={{
            background: "repeating-radial-gradient(transparent 0 4px, rgba(0,0,0,.45) 5px 6px)",
          }}
        />
        <div className="relative grid h-24 w-24 place-items-center rounded-full border-2 border-ink bg-tomato px-2 text-center font-hand text-lg font-bold leading-tight text-ink shadow-inner sm:h-28 sm:w-28 sm:text-xl">
          <span className="max-w-full truncate">{label}</span>
          <span className="absolute h-4 w-4 rounded-full border-2 border-ink bg-paper" />
        </div>
      </div>

      {/* Playful pivoting tonearm needle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 top-0 origin-[16px_16px] transition-transform duration-500 ease-out sm:-right-6"
        style={{ transform: `rotate(${isPlaying ? 18 : -16}deg)` }}
      >
        <svg width="72" height="128" viewBox="0 0 72 128" fill="none">
          <circle cx="16" cy="16" r="12" fill="#ffd84d" stroke="#1d2140" strokeWidth="3" />
          <circle cx="16" cy="16" r="4" fill="#1d2140" />
          <path d="M16 28 L24 96 L48 112" stroke="#1d2140" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="40" y="106" width="16" height="12" rx="3" transform="rotate(28 48 112)" fill="#ff5a3c" stroke="#1d2140" strokeWidth="2.5" />
        </svg>
      </div>

      {/* Floating notes appear only while music is genuinely playing */}
      <AnimatePresence>
        {isPlaying &&
          notes.map(({ Icon, className, delay, dx }, i) => (
            <motion.div
              key={i}
              aria-hidden="true"
              initial={{ y: 8, x: 0, opacity: 0, scale: 0.7 }}
              animate={{
                y: [-4, -38],
                x: [0, dx],
                opacity: [0, 1, 0],
                scale: [0.85, 1.1, 0.9],
              }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{
                repeat: Infinity,
                duration: 2.2,
                delay,
                ease: "easeOut",
              }}
              className={`pointer-events-none absolute ${className} drop-shadow-[2px_2px_0_#fdfcf5]`}
            >
              <Icon size={32} strokeWidth={2.4} />
            </motion.div>
          ))}
      </AnimatePresence>
    </div>
  );
}

function ErrorCard({ title, message }: { title: string; message: string }) {
  return (
    <div
      role="alert"
      className="flex w-full max-w-md items-start gap-3 rounded-2xl border-2 border-ink bg-paper p-4 text-left shadow-[4px_4px_0_#1d2140]"
    >
      <AlertCircle className="mt-0.5 shrink-0 text-tomato" size={24} strokeWidth={2.2} />
      <div className="space-y-1">
        <p className="font-hand text-2xl font-bold leading-none text-ink">{title}</p>
        <p className="text-sm leading-relaxed text-ink/80">{message}</p>
      </div>
    </div>
  );
}

function rangeTrackBackground(percent: number, fillColor = "#ff5a3c") {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return `linear-gradient(to right, ${fillColor} 0%, ${fillColor} ${clamped}%, #fdfcf5 ${clamped}%, #fdfcf5 100%)`;
}

// ---------- Option A: Real Spotify Embedded Player ----------

function SpotifyPlayer({
  config,
  friendName,
}: {
  config: SpotifyMusicConfig;
  friendName: string;
}) {
  const parsed = useMemo(() => parseSpotifyTrack(config.spotifyUrl), [config.spotifyUrl]);
  const clipResult = useMemo(() => resolveClip(config.clip), [config.clip]);
  const activeClip = clipResult.ok ? clipResult.clip : null;

  const embedHostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SpotifyEmbedController | null>(null);
  const lastSeekAtRef = useRef(0);
  const endedAtClipRef = useRef(false);

  const [embedMode, setEmbedMode] = useState<"loading" | "api" | "fallback">("loading");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(activeClip?.start ?? 0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPreview, setSeekPreview] = useState(0);

  const isPreviewLimited = Boolean(activeClip && duration > 0 && duration <= activeClip.start);
  const clipStart = activeClip && !isPreviewLimited ? activeClip.start : 0;
  const clipEnd =
    activeClip && !isPreviewLimited && activeClip.end !== undefined
      ? duration > 0
        ? Math.min(activeClip.end, duration)
        : activeClip.end
      : duration;

  useEffect(() => {
    if (!parsed.ok || !clipResult.ok) return;
    let cancelled = false;
    let isReady = false;
    let readyTimer: number | undefined;
    const hostEl = embedHostRef.current;

    lastSeekAtRef.current = 0;
    endedAtClipRef.current = false;
    setEmbedMode("loading");
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(activeClip?.start ?? 0);
    setDuration(0);

    // If the Spotify Iframe API doesn't become ready quickly (e.g. slow mobile network/adblocker), fall back to direct iframe
    readyTimer = window.setTimeout(() => {
      if (!cancelled) {
        if (isReady && controllerRef.current) {
          try {
            controllerRef.current.destroy();
          } catch {
            // ignore
          }
        }
        controllerRef.current = null;
        setEmbedMode("fallback");
      }
    }, 2500);

    loadSpotifyIFrameAPI()
      .then((IFrameAPI) => {
        if (cancelled || !embedHostRef.current) return;
        embedHostRef.current.innerHTML = "";
        IFrameAPI.createController(
          embedHostRef.current,
          {
            uri: parsed.uri,
            width: "100%",
            height: 152,
            ...(activeClip ? { startAt: Math.floor(activeClip.start) } : {}),
          },
          (controller) => {
            if (cancelled) {
              try {
                controller.destroy();
              } catch {
                // ignore
              }
              return;
            }
            controllerRef.current = controller;
            const createdIframe = embedHostRef.current?.querySelector("iframe");
            if (createdIframe) {
              createdIframe.setAttribute(
                "allow",
                "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
              );
              createdIframe.style.width = "100%";
              createdIframe.style.minWidth = "280px";
              createdIframe.style.minHeight = "152px";
              createdIframe.style.display = "block";
              createdIframe.style.border = "0";
            }
            controller.addListener("ready", () => {
              if (cancelled) return;
              isReady = true;
              if (readyTimer) window.clearTimeout(readyTimer);
              setEmbedMode("api");
            });
            controller.addListener("playback_update", (e) => {
              if (cancelled) return;
              const { isPaused, isBuffering: buffering, position, duration: dur } = e.data;
              const posSec = Number.isFinite(position) ? position / 1000 : 0;
              const durSec = Number.isFinite(dur) && dur > 0 ? dur / 1000 : 0;
              if (durSec > 0) setDuration(durSec);

              const now = Date.now();
              const canClip = Boolean(activeClip && durSec > activeClip.start);

              if (canClip && activeClip && !isPaused && !buffering) {
                const targetEnd =
                  activeClip.end !== undefined ? Math.min(activeClip.end, durSec) : durSec;

                // If user hits play after reaching the clip end or before clip start, jump right to clip start
                if (endedAtClipRef.current || posSec < activeClip.start - 1) {
                  if (now - lastSeekAtRef.current > 1200) {
                    lastSeekAtRef.current = now;
                    endedAtClipRef.current = false;
                    setCurrentTime(activeClip.start);
                    controller.seek(activeClip.start);
                  }
                } else if (activeClip.end !== undefined && posSec >= targetEnd - 0.15) {
                  endedAtClipRef.current = true;
                  setIsPlaying(false);
                  setIsBuffering(false);
                  setCurrentTime(targetEnd);
                  controller.pause();
                  return;
                }
              }

              setIsPlaying(!isPaused && !buffering);
              setIsBuffering(Boolean(buffering));
              if (Number.isFinite(position)) {
                setCurrentTime(posSec);
              }
            });
          },
        );
      })
      .catch(() => {
        if (cancelled) return;
        if (readyTimer) window.clearTimeout(readyTimer);
        setEmbedMode("fallback");
      });

    return () => {
      cancelled = true;
      if (readyTimer) window.clearTimeout(readyTimer);
      if (isReady && controllerRef.current) {
        try {
          controllerRef.current.pause();
          controllerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      controllerRef.current = null;
      if (hostEl) hostEl.innerHTML = "";
    };
  }, [parsed, clipResult.ok, activeClip]);

  const handleTogglePlay = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (
      !isPlaying &&
      activeClip &&
      !isPreviewLimited &&
      duration > activeClip.start &&
      (endedAtClipRef.current || currentTime < activeClip.start - 0.5 || (activeClip.end !== undefined && currentTime >= clipEnd - 0.2))
    ) {
      lastSeekAtRef.current = Date.now();
      endedAtClipRef.current = false;
      setCurrentTime(activeClip.start);
      controller.seek(activeClip.start);
    }
    controller.togglePlay();
  }, [activeClip, clipEnd, currentTime, duration, isPlaying, isPreviewLimited]);

  const windowDuration = clipEnd > clipStart ? clipEnd - clipStart : 0;
  const rawDisplayed = isSeeking ? seekPreview : Math.max(0, currentTime - clipStart);
  const clampedDisplayed = windowDuration > 0 ? Math.min(windowDuration, rawDisplayed) : rawDisplayed;
  const progressPct = windowDuration > 0 ? (clampedDisplayed / windowDuration) * 100 : 0;

  const fallbackEmbedUrl = parsed.ok
    ? activeClip
      ? `${parsed.embedUrl}&t=${Math.floor(activeClip.start)}`
      : parsed.embedUrl
    : "";

  const handleSpotifySeekCommit = useCallback(
    (relativeSec: number) => {
      setIsSeeking(false);
      endedAtClipRef.current = false;
      lastSeekAtRef.current = Date.now();
      const target = Math.max(clipStart, Math.min(clipEnd || relativeSec + clipStart, clipStart + relativeSec));
      setCurrentTime(target);
      controllerRef.current?.seek(target);
    },
    [clipStart, clipEnd],
  );

  return (
    <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
      <div className="flex justify-center">
        <VinylRecord label={friendName} isPlaying={isPlaying} />
      </div>

      {!parsed.ok ? (
        <div className="flex justify-center md:justify-start">
          <ErrorCard title="Spotify link needs a fix" message={parsed.error} />
        </div>
      ) : !clipResult.ok ? (
        <div className="flex justify-center md:justify-start">
          <ErrorCard title="Clip time needs a fix" message={clipResult.error} />
        </div>
      ) : (
        <div className="mx-auto w-full min-w-[280px] max-w-md space-y-4 md:mx-0 md:max-w-lg">
          {/* Custom scrapbook control bar synced to real Spotify Iframe API events when available */}
          <div className="relative rounded-2xl border-2 border-ink bg-paper p-3 shadow-[5px_5px_0_#1d2140] sm:p-4">
            <span className="tape" />
            <div className="flex items-center gap-3 pt-1">
              {embedMode === "api" && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.06, rotate: -3 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? "Pause Spotify track" : "Play Spotify track"}
                  className="hidden h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-butter text-ink shadow-[3px_3px_0_#1d2140] md:grid"
                >
                  {isBuffering ? (
                    <Loader2 size={22} className="animate-spin" />
                  ) : isPlaying ? (
                    <Pause size={22} fill="currentColor" />
                  ) : (
                    <Play size={22} fill="currentColor" className="ml-0.5" />
                  )}
                </motion.button>
              )}

              <div className="min-w-0 flex-1 text-left">
                <p className="truncate font-hand text-2xl font-bold leading-tight text-ink">
                  {config.title?.trim() || "Spotify Track"}
                </p>
                <p className="text-xs font-medium text-ink/65">
                  {embedMode === "api"
                    ? isPlaying
                      ? activeClip && !isPreviewLimited
                        ? `Playing favorite part (${activeClip.label})`
                        : "Now spinning via Spotify"
                      : isBuffering
                        ? "Buffering from Spotify…"
                        : activeClip && !isPreviewLimited
                          ? `Tap Spotify's play button below for ${activeClip.label}`
                          : "Tap Spotify's play button below to listen"
                    : embedMode === "fallback"
                      ? activeClip
                        ? `Tap Spotify's play button below (${activeClip.label})`
                        : "Tap Spotify's play button below to listen"
                      : "Loading Spotify player…"}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded-full border border-ink/20 bg-mint px-2.5 py-0.5 font-hand text-sm font-bold text-ink">
                  Spotify
                </span>
                {activeClip && (
                  <span className="rounded-full border border-ink/20 bg-butter px-2 py-0.5 font-hand text-xs font-bold text-ink">
                    {activeClip.label}
                  </span>
                )}
              </div>
            </div>

            {activeClip && (isPreviewLimited || embedMode === "fallback") && (
              <p className="mt-2.5 rounded-xl border border-dashed border-ink/25 bg-butter/40 px-3 py-1.5 text-left text-xs leading-snug text-ink/85">
                {isPreviewLimited
                  ? `Sign in to Spotify in this browser to play the exact ${activeClip.label} clip (Spotify limits guest embeds to a 30s preview).`
                  : `Sign in to Spotify in this browser to jump to the exact ${activeClip.label} part.`}
              </p>
            )}

            {embedMode === "api" && (
              <div className="mt-3 space-y-1">
                <input
                  type="range"
                  min={0}
                  max={windowDuration > 0 ? windowDuration : 1}
                  step={0.1}
                  value={Math.min(clampedDisplayed, windowDuration > 0 ? windowDuration : 1)}
                  disabled={windowDuration <= 0}
                  aria-label="Seek Spotify clip position"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setIsSeeking(true);
                    setSeekPreview(next);
                  }}
                  onPointerUp={(e) => handleSpotifySeekCommit(Number((e.target as HTMLInputElement).value))}
                  onKeyUp={(e) => handleSpotifySeekCommit(Number((e.target as HTMLInputElement).value))}
                  className="scrap-range w-full"
                  style={{ background: rangeTrackBackground(progressPct, "#ff5a3c") }}
                />
                <div className="flex justify-between font-hand text-base font-bold text-ink/80">
                  <span>
                    {activeClip && !isPreviewLimited
                      ? formatTime(clipStart + clampedDisplayed)
                      : formatTime(clampedDisplayed)}
                  </span>
                  <span>
                    {windowDuration > 0
                      ? activeClip && !isPreviewLimited
                        ? formatTime(clipEnd)
                        : formatTime(windowDuration)
                      : activeClip
                        ? activeClip.end !== undefined
                          ? formatTime(activeClip.end)
                          : "--:--"
                        : "--:--"}
                  </span>
                </div>
              </div>
            )}

            {/* Real Spotify Embedded Player — min 280px wide, full 152px height, direct tap-to-play */}
            <div className="relative z-10 mt-3 w-full min-w-[280px] overflow-hidden rounded-xl border-2 border-ink/15 bg-ink/5 pointer-events-auto">
              {embedMode !== "fallback" ? (
                <div ref={embedHostRef} className="min-h-[152px] w-full min-w-[280px]" />
              ) : (
                <iframe
                  title={config.title?.trim() || "Spotify track player"}
                  src={fallbackEmbedUrl}
                  width="100%"
                  height="152"
                  loading="eager"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  className="block min-h-[152px] w-full min-w-[280px] border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Option B: Custom HTML5 Audio Player ----------

function AudioPlayer({
  config,
  friendName,
}: {
  config: AudioMusicConfig;
  friendName: string;
}) {
  const validation = useMemo(() => validateAudioUrl(config.audioUrl), [config.audioUrl]);
  const clipResult = useMemo(() => resolveClip(config.clip), [config.clip]);
  const activeClip = clipResult.ok ? clipResult.clip : null;

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(activeClip?.start ?? 0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPreview, setSeekPreview] = useState(0);

  const clipStart = activeClip ? activeClip.start : 0;
  const clipEnd =
    activeClip?.end !== undefined
      ? duration > 0
        ? Math.min(activeClip.end, duration)
        : activeClip.end
      : duration;

  // Sync default volume & clean up playback on unmount / source change
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = volume;
    return () => {
      el.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validation]);

  // Frame-accurate clip end stop so playback doesn't overshoot past clip.end
  useEffect(() => {
    if (!isPlaying || !activeClip || activeClip.end === undefined || duration <= 0) return;
    let rafId = 0;
    const stopAt = Math.min(activeClip.end, duration);

    const tick = () => {
      const el = audioRef.current;
      if (!el) return;
      if (el.currentTime >= stopAt) {
        el.pause();
        el.currentTime = activeClip.start;
        setCurrentTime(activeClip.start);
        setIsPlaying(false);
        return;
      }
      if (!isSeeking) setCurrentTime(el.currentTime);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, activeClip, duration, isSeeking]);

  const handleTogglePlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || !validation.ok || !clipResult.ok) return;

    if (!el.paused) {
      el.pause();
      return;
    }

    if (activeClip && duration > 0 && activeClip.start >= duration) {
      setError(`Clip start (${formatTime(activeClip.start)}) is past the end of this audio file.`);
      return;
    }

    if (activeClip) {
      const stopAt =
        activeClip.end !== undefined
          ? duration > 0
            ? Math.min(activeClip.end, duration)
            : activeClip.end
          : duration;
      if (el.currentTime < activeClip.start - 0.05 || (stopAt > 0 && el.currentTime >= stopAt - 0.1)) {
        el.currentTime = activeClip.start;
        setCurrentTime(activeClip.start);
      }
    }

    setError(null);
    setIsBuffering(true);
    try {
      await el.play();
    } catch (err) {
      setIsPlaying(false);
      setIsBuffering(false);
      if (err instanceof DOMException) {
        if (err.name === "AbortError") return;
        if (err.name === "NotAllowedError") {
          setError("Your browser blocked playback. Tap the play button again to start the song.");
          return;
        }
        if (err.name === "NotSupportedError") {
          setError("This audio format isn't supported by your browser. Try an MP3 file instead.");
          return;
        }
      }
      setError("Couldn't play this audio file. Check that the file path exists and is valid.");
    }
  }, [validation.ok, clipResult.ok, activeClip, duration]);

  const handleSeekCommit = useCallback(
    (relativeSec: number) => {
      const el = audioRef.current;
      setIsSeeking(false);
      if (!el || !Number.isFinite(relativeSec)) return;
      const maxTime = clipEnd > clipStart ? clipEnd : el.duration || clipStart + relativeSec;
      const clamped = Math.max(clipStart, Math.min(clipStart + relativeSec, maxTime));
      el.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [clipStart, clipEnd],
  );

  const handleVolumeChange = useCallback((next: number) => {
    const el = audioRef.current;
    setVolume(next);
    const shouldMute = next === 0;
    setMuted(shouldMute);
    if (el) {
      el.volume = next;
      el.muted = shouldMute;
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const el = audioRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (el) {
      el.muted = nextMuted;
      if (!nextMuted && el.volume === 0) {
        el.volume = 0.5;
        setVolume(0.5);
      }
    }
  }, [muted]);

  const handleAudioError = useCallback(() => {
    const el = audioRef.current;
    setIsPlaying(false);
    setIsBuffering(false);
    const code = el?.error?.code;
    if (code === MediaError.MEDIA_ERR_NETWORK) {
      setError("Network error while loading the song. Check your connection and try again.");
    } else if (code === MediaError.MEDIA_ERR_DECODE) {
      setError("This audio file couldn't be decoded. It may be corrupted or an unsupported codec.");
    } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
      setError(
        `Couldn't find or play "${config.audioUrl}". Make sure the file is inside public/music/ and uses MP3, WAV, OGG, or M4A.`,
      );
    } else {
      setError("Couldn't load this audio file. Double-check audioUrl in config/personal.ts.");
    }
  }, [config.audioUrl]);

  const windowDuration = clipEnd > clipStart ? clipEnd - clipStart : 0;
  const rawDisplayed = isSeeking ? seekPreview : Math.max(0, currentTime - clipStart);
  const clampedDisplayed = windowDuration > 0 ? Math.min(windowDuration, rawDisplayed) : rawDisplayed;
  const progressPct = windowDuration > 0 ? (clampedDisplayed / windowDuration) * 100 : 0;
  const effectiveVolume = muted ? 0 : volume;
  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
      <div className="flex justify-center">
        <VinylRecord label={friendName} isPlaying={isPlaying} />
      </div>

      {!validation.ok ? (
        <div className="flex justify-center md:justify-start">
          <ErrorCard title="Audio file path needs a fix" message={validation.error} />
        </div>
      ) : !clipResult.ok ? (
        <div className="flex justify-center md:justify-start">
          <ErrorCard title="Clip time needs a fix" message={clipResult.error} />
        </div>
      ) : (
        <div className="mx-auto w-full max-w-md space-y-3 md:mx-0 md:max-w-lg">
          <audio
            ref={audioRef}
            src={validation.src}
            preload="metadata"
            playsInline
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur)) {
                setDuration(dur);
                if (activeClip && activeClip.start < dur && e.currentTarget.currentTime < activeClip.start) {
                  e.currentTarget.currentTime = activeClip.start;
                  setCurrentTime(activeClip.start);
                }
              }
              setError(null);
            }}
            onDurationChange={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur)) setDuration(dur);
            }}
            onCanPlay={() => setIsBuffering(false)}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => {
              setIsPlaying(true);
              setIsBuffering(false);
              setError(null);
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => {
              setIsPlaying(false);
              setIsBuffering(false);
            }}
            onEnded={() => {
              setIsPlaying(false);
              setIsBuffering(false);
              if (audioRef.current) audioRef.current.currentTime = clipStart;
              setCurrentTime(clipStart);
            }}
            onTimeUpdate={(e) => {
              if (isSeeking) return;
              const t = e.currentTarget.currentTime;
              if (activeClip?.end !== undefined && duration > 0 && t >= Math.min(activeClip.end, duration)) {
                e.currentTarget.pause();
                e.currentTarget.currentTime = clipStart;
                setCurrentTime(clipStart);
                setIsPlaying(false);
                return;
              }
              setCurrentTime(t);
            }}
            onVolumeChange={(e) => {
              setVolume(e.currentTarget.volume);
              setMuted(e.currentTarget.muted);
            }}
            onError={handleAudioError}
          />

          <div className="relative rounded-2xl border-2 border-ink bg-paper p-5 shadow-[5px_5px_0_#1d2140]">
            <span className="tape" />

            {/* Top row: play/pause, song title/artist, format + clip badges */}
            <div className="flex items-center gap-4 pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.07, rotate: -3 }}
                whileTap={{ scale: 0.93 }}
                onClick={handleTogglePlay}
                aria-label={isPlaying ? `Pause ${config.title}` : `Play ${config.title}`}
                aria-pressed={isPlaying}
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-ink bg-butter text-ink shadow-[3px_3px_0_#1d2140]"
              >
                {isBuffering ? (
                  <Loader2 size={24} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={24} fill="currentColor" />
                ) : (
                  <Play size={24} fill="currentColor" className="ml-0.5" />
                )}
              </motion.button>

              <div className="min-w-0 flex-1 text-left">
                <p className="truncate font-hand text-3xl font-bold leading-none text-ink">
                  {config.title}
                </p>
                <p className="mt-1 truncate text-sm text-ink/70">
                  {config.artist ||
                    (isPlaying
                      ? activeClip
                        ? `Playing favorite part (${activeClip.label})`
                        : "Now playing"
                      : isBuffering
                        ? "Loading audio…"
                        : activeClip
                          ? `Press play for ${activeClip.label}`
                          : "Press play to listen")}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                {validation.extension && (
                  <span className="rounded-full border border-ink/20 bg-mint px-2.5 py-0.5 font-hand text-sm font-bold uppercase text-ink">
                    {validation.extension}
                  </span>
                )}
                {activeClip && (
                  <span className="rounded-full border border-ink/20 bg-butter px-2 py-0.5 font-hand text-xs font-bold text-ink">
                    {activeClip.label}
                  </span>
                )}
              </div>
            </div>

            {/* Seek / progress bar */}
            <div className="mt-5 space-y-1.5">
              <input
                type="range"
                min={0}
                max={windowDuration > 0 ? windowDuration : 1}
                step={0.1}
                value={Math.min(clampedDisplayed, windowDuration > 0 ? windowDuration : 1)}
                disabled={windowDuration <= 0}
                aria-label="Seek song position"
                onChange={(e) => {
                  setIsSeeking(true);
                  setSeekPreview(Number(e.target.value));
                }}
                onPointerUp={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                onKeyUp={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                onMouseUp={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                className="scrap-range w-full"
                style={{ background: rangeTrackBackground(progressPct, "#ff5a3c") }}
              />
              <div className="flex justify-between font-hand text-lg font-bold text-ink/80">
                <span aria-label="Current playback time">
                  {activeClip ? formatTime(clipStart + clampedDisplayed) : formatTime(clampedDisplayed)}
                </span>
                <span aria-label="Total duration">
                  {windowDuration > 0
                    ? activeClip
                      ? formatTime(clipEnd)
                      : formatTime(windowDuration)
                    : activeClip?.end !== undefined
                      ? formatTime(activeClip.end)
                      : "--:--"}
                </span>
              </div>
            </div>

            {/* Volume row */}
            <div className="mt-3 flex items-center gap-3 border-t border-dashed border-ink/20 pt-3">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted || volume === 0 ? "Unmute audio" : "Mute audio"}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper text-ink transition hover:bg-butter"
              >
                <VolumeIcon size={18} strokeWidth={2.2} />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={effectiveVolume}
                aria-label="Volume"
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="scrap-range w-full max-w-[160px]"
                style={{ background: rangeTrackBackground(effectiveVolume * 100, "#2f5fd0") }}
              />
              <span className="ml-auto font-hand text-base font-bold text-ink/70">
                {Math.round(effectiveVolume * 100)}%
              </span>
            </div>
          </div>

          {error && <ErrorCard title="Playback hiccup" message={error} />}
        </div>
      )}
    </div>
  );
}

// ---------- Main Song Section ----------

export default function Song({
  content,
  friendName: friendNameProp,
}: {
  content?: MusicSectionContent;
  friendName?: string;
}) {
  const friendName = friendNameProp?.trim() || personal.friendName;
  const heading = content?.heading ?? "Somehow, this reminds me of you.";

  const music: MusicConfig = content
    ? content.type === "audio"
      ? {
          type: "audio",
          audioUrl: content.audioUrl,
          title: content.title || "Our Song",
          artist: content.artist || undefined,
          clip: content.clipStart.trim()
            ? {
                start: content.clipStart.trim(),
                ...(content.clipEnd.trim() ? { end: content.clipEnd.trim() } : {}),
              }
            : undefined,
          message: content.description || undefined,
        }
      : {
          type: "spotify",
          spotifyUrl: content.spotifyUrl,
          title: content.title || undefined,
          clip: content.clipStart.trim()
            ? {
                start: content.clipStart.trim(),
                ...(content.clipEnd.trim() ? { end: content.clipEnd.trim() } : {}),
              }
            : undefined,
          message: content.description || undefined,
        }
    : personal.music;

  const noteText = music.message?.trim() || personal.songMessage;

  return (
    <>
      <h2 className="heading-halo text-center font-hand text-4xl font-bold text-ink md:text-5xl">
        {heading}
      </h2>

      {music.type === "spotify" ? (
        <SpotifyPlayer
          key={`spotify:${music.spotifyUrl}:${JSON.stringify(music.clip ?? null)}`}
          config={music}
          friendName={friendName}
        />
      ) : (
        <AudioPlayer
          key={`audio:${music.audioUrl}:${JSON.stringify(music.clip ?? null)}`}
          config={music}
          friendName={friendName}
        />
      )}

      <p className="max-w-sm rotate-1 border-2 border-ink bg-butter p-4 text-center font-hand text-2xl shadow-[4px_4px_0_#1d2140]">
        {noteText}
      </p>
    </>
  );
}
