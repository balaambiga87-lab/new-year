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
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { personal } from "@/config/personal";
import type { MusicSectionContent } from "@/lib/content-types";
import {
  resolveClip,
  validateAudioUrl,
  type AudioMusicConfig,
} from "@/lib/music";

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

// ---------- Custom HTML5 Audio Player ----------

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

    const mediaDuration =
      duration > 0 ? duration : Number.isFinite(el.duration) ? el.duration : 0;

    if (activeClip && mediaDuration > 0 && activeClip.start >= mediaDuration) {
      setError("The selected audio clip is past the end of this audio file.");
      return;
    }

    // Ensure desktop browsers begin buffering immediately on interaction
    if (el.preload !== "auto") {
      el.preload = "auto";
    }
    if (el.readyState === 0 && el.networkState === HTMLMediaElement.NETWORK_EMPTY) {
      el.load();
    }

    if (activeClip && el.readyState >= 1) {
      const stopAt =
        activeClip.end !== undefined
          ? mediaDuration > 0
            ? Math.min(activeClip.end, mediaDuration)
            : activeClip.end
          : mediaDuration;
      if (el.currentTime < activeClip.start - 0.05 || (stopAt > 0 && el.currentTime >= stopAt - 0.1)) {
        el.currentTime = activeClip.start;
        setCurrentTime(activeClip.start);
      }
    }

    setError(null);
    setIsBuffering(true);
    try {
      await el.play();
      if (activeClip && el.currentTime < activeClip.start - 0.5) {
        el.currentTime = activeClip.start;
        setCurrentTime(activeClip.start);
      }
      if (el.readyState >= 3) {
        setIsBuffering(false);
      }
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

  const handleReplay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || !validation.ok || !clipResult.ok) return;
    if (el.preload !== "auto") {
      el.preload = "auto";
    }
    if (el.readyState === 0 && el.networkState === HTMLMediaElement.NETWORK_EMPTY) {
      el.load();
    }
    if (el.readyState >= 1) {
      el.currentTime = clipStart;
      setCurrentTime(clipStart);
    }
    setError(null);
    setIsBuffering(true);
    try {
      await el.play();
      if (activeClip && el.currentTime < activeClip.start - 0.5) {
        el.currentTime = activeClip.start;
        setCurrentTime(activeClip.start);
      }
      if (el.readyState >= 3) {
        setIsBuffering(false);
      }
    } catch (err) {
      setIsPlaying(false);
      setIsBuffering(false);
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError("Tap play to start the song.");
    }
  }, [validation.ok, clipResult.ok, clipStart, activeClip]);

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
              if (Number.isFinite(dur)) {
                setDuration(dur);
                if (activeClip && activeClip.start < dur && e.currentTarget.currentTime < activeClip.start) {
                  e.currentTarget.currentTime = activeClip.start;
                  setCurrentTime(activeClip.start);
                }
              }
            }}
            onCanPlay={() => setIsBuffering(false)}
            onCanPlayThrough={() => setIsBuffering(false)}
            onSeeked={(e) => {
              if (e.currentTarget.readyState >= 3) {
                setIsBuffering(false);
              }
            }}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={(e) => {
              if (activeClip && e.currentTarget.currentTime < activeClip.start - 0.5) {
                e.currentTarget.currentTime = activeClip.start;
                setCurrentTime(activeClip.start);
              }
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
              const mediaDur =
                duration > 0
                  ? duration
                  : Number.isFinite(e.currentTarget.duration)
                    ? e.currentTarget.duration
                    : 0;
              if (activeClip?.end !== undefined && mediaDur > 0 && t >= Math.min(activeClip.end, mediaDur)) {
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

            {/* Top row: play/pause, replay, song title/artist, format badge */}
            <div className="flex items-center gap-3 pt-1">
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

              <motion.button
                type="button"
                whileHover={{ scale: 1.07, rotate: -8 }}
                whileTap={{ scale: 0.93 }}
                onClick={handleReplay}
                aria-label={`Replay ${config.title}`}
                title="Replay"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper text-ink shadow-[2px_2px_0_#1d2140] transition hover:bg-mint"
              >
                <RotateCcw size={18} strokeWidth={2.3} />
              </motion.button>

              <div className="min-w-0 flex-1 text-left">
                <p className="truncate font-hand text-3xl font-bold leading-none text-ink">
                  {config.title}
                </p>
                <p className="mt-1 truncate text-sm text-ink/70">
                  {config.artist ||
                    (isPlaying
                      ? "Playing our favorite part"
                      : isBuffering
                        ? "Loading audio…"
                        : "Press play to listen")}
                </p>
              </div>

              {validation.extension && (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="rounded-full border border-ink/20 bg-mint px-2.5 py-0.5 font-hand text-sm font-bold uppercase text-ink">
                    {validation.extension}
                  </span>
                </div>
              )}
            </div>

            {/* Seek / progress bar (no timestamps shown) */}
            <div className="mt-5">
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

  const defaultAudioUrl =
    personal.music.type === "audio" && personal.music.audioUrl.trim()
      ? personal.music.audioUrl.trim()
      : "/music/our-song.mp3";

  const music: AudioMusicConfig = content
    ? {
        type: "audio",
        audioUrl: content.audioUrl?.trim() || defaultAudioUrl,
        title: content.title?.trim() || "Our Song",
        artist: content.artist?.trim() || undefined,
        clip: {
          start: content.clipStart?.trim() || "2:48",
          end: content.clipEnd?.trim() || "3:18",
        },
        message: content.description || undefined,
      }
    : personal.music.type === "audio"
      ? personal.music
      : {
          type: "audio",
          audioUrl: defaultAudioUrl,
          title: personal.music.title || "Our Song",
          clip: personal.music.clip ?? { start: "2:48", end: "3:18" },
          message: personal.music.message,
        };

  const noteText = music.message?.trim() || personal.songMessage;

  return (
    <>
      <h2 className="heading-halo text-center font-hand text-4xl font-bold text-ink md:text-5xl">
        {heading}
      </h2>

      <AudioPlayer
        key={`audio:${music.audioUrl}:${JSON.stringify(music.clip ?? null)}`}
        config={music}
        friendName={friendName}
      />

      <p className="max-w-sm rotate-1 border-2 border-ink bg-butter p-4 text-center font-hand text-2xl shadow-[4px_4px_0_#1d2140]">
        {noteText}
      </p>
    </>
  );
}
