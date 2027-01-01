"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, HelpCircle, Loader2, Smile, Sparkles, Star } from "lucide-react";
import { personal } from "@/config/personal";
import { getImageStyle, shouldBypassImageOptimizer, type PublicCalendarContent } from "@/lib/content-types";
import Button from "./Button";

type CalendarProps = {
  onNext: () => void;
  content?: PublicCalendarContent;
  previewMode?: boolean;
};

export default function Calendar({ onNext, content, previewMode = false }: CalendarProps) {
  const heading = content?.heading ?? "Well, look who made it here! 👀";
  const question = content?.question ?? "Let's see how good your memory really is...";
  const description =
    content?.description?.trim() || "Do you remember the month we first talked? Come on, this should be easy! 😉";
  const teaser =
    content?.teaser?.trim() || "Get this right to unlock the next little surprise. There's more magic waiting for you! 💌";
  const buttonText = content?.buttonText ?? "Let's see if you remember!";
  const inputPlaceholder = content?.inputPlaceholder ?? "Enter the month...";
  const year = content?.displayYear ?? personal.met.year;
  const month = content?.displayMonth ?? 12;
  const day = content?.displayDay ?? personal.met.day;
  const hasExactDate = content?.hasExactDate ?? false;

  const blanks = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const monthName = new Date(year, month - 1).toLocaleString("en", { month: "long" });

  const [answer, setAnswer] = useState("");
  const [checking, setChecking] = useState(false);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; message: string; hint?: string } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Silently warm up verify route so clicking submit responds instantly
  useEffect(() => {
    if (previewMode) return;
    fetch("/api/calendar/verify", { method: "HEAD" }).catch(() => {});
  }, [previewMode]);

  const doodles = [
    [Star, "-left-6 top-8 fill-butter text-ink"],
    [Sparkles, "-right-6 top-1/3 fill-mint text-cobalt"],
    [Smile, "-bottom-6 left-8 fill-tomato text-ink"],
  ] as const;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode || solved || checking) return;

    setChecking(true);
    try {
      const res = await fetch("/api/calendar/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      const data = (await res.json()) as { correct?: boolean; message?: string; hint?: string; error?: string };

      if (!res.ok) {
        setFeedback({ kind: "error", message: data.error || "Couldn't check your answer. Please try again." });
        setShakeKey((k) => k + 1);
        return;
      }

      if (data.correct) {
        setSolved(true);
        setFeedback({
          kind: "success",
          message:
            data.message ||
            content?.successMessage ||
            "Okayyy, you do remember! Looks like your memory isn't that bad after all. ✨",
        });
        window.requestAnimationFrame(() => onNext());
      } else {
        setFeedback({
          kind: "error",
          message:
            data.hint ??
            content?.hint ??
            "Oops! Not quite. Dig a little deeper into those memories. You might need another clue! 🤭",
        });
        setShakeKey((k) => k + 1);
      }
    } catch {
      setFeedback({ kind: "error", message: "Network hiccup — please try again in a second." });
      setShakeKey((k) => k + 1);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-10">
      <h1 className="heading-halo text-center font-hand text-4xl font-bold text-ink md:text-6xl">{heading}</h1>

      <div className="grid w-full grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] md:gap-12">
        {/* Left column: existing tilted scrapbook calendar */}
        <div className="mx-auto w-full max-w-sm">
          <div className="relative w-full -rotate-2 border border-ink/10 bg-paper p-6 shadow-2xl">
            <div className="tape" />
            {doodles.map(([Icon, pos], i) => (
              <motion.div
                key={i}
                className={`absolute ${pos} drop-shadow-[2px_3px_0_rgba(29,33,64,0.25)]`}
                animate={{ y: [0, -10, 0], rotate: [-8, 8, -8] }}
                transition={{ repeat: Infinity, duration: 3 + i }}
              >
                <Icon size={44} strokeWidth={1.8} />
              </motion.div>
            ))}

            <h2 className="mb-3 text-center font-hand text-4xl font-bold text-tomato">
              {solved || previewMode ? `${monthName} ${year}` : `??? ${year}`}
            </h2>
            <div className="grid grid-cols-7 gap-1 text-center font-hand text-xl">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <b key={i}>{d}</b>
              ))}
              {Array.from({ length: blanks }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
                const highlight = (solved || previewMode) && hasExactDate && d === day;
                return highlight ? (
                  <motion.span
                    key={d}
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ repeat: Infinity, duration: 1.6 }}
                    className="rounded-full bg-butter font-bold ring-2 ring-tomato"
                  >
                    {d}
                  </motion.span>
                ) : (
                  <span key={d} className={solved || previewMode ? "" : "opacity-45"}>
                    {d}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: playful question, month input, submit button, feedback */}
        <motion.form
          key={shakeKey}
          onSubmit={handleSubmit}
          animate={shakeKey > 0 && feedback?.kind === "error" ? { x: [0, -10, 10, -7, 7, -3, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
          className="relative mx-auto w-full max-w-md space-y-4 rounded-2xl border-2 border-ink bg-paper/95 p-6 text-left shadow-[6px_6px_0_#1d2140] backdrop-blur-sm md:mx-0 md:max-w-none"
        >
          <span className="tape" />

          <div className="space-y-2 pt-1">
            <h2 className="font-hand text-3xl font-bold leading-tight text-ink">{question}</h2>
            <p className="text-base leading-relaxed text-ink/80">{description}</p>
          </div>

          {content?.imageUrl?.trim() && (
            <div className="relative h-36 w-full overflow-hidden rounded-xl border border-ink/15 bg-white">
              <Image
                src={content.imageUrl}
                alt="Calendar memory"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 448px"
                unoptimized={shouldBypassImageOptimizer(content.imageUrl)}
                style={getImageStyle(content.imageAdjust)}
              />
            </div>
          )}

          <input
            id="calendar-month-input"
            type="text"
            aria-label="Enter the month"
            autoComplete="off"
            value={answer}
            disabled={solved || previewMode}
            onChange={(e) => {
              setAnswer(e.target.value);
              if (feedback?.kind === "error") setFeedback(null);
            }}
            placeholder={inputPlaceholder}
            className="h-[48px] w-full rounded-xl border-2 border-ink bg-white px-4 text-base font-medium text-ink placeholder:text-ink/45 focus:border-cobalt focus:outline-none disabled:bg-mint/20"
          />

          <AnimatePresence mode="wait">
            {feedback && (
              <motion.div
                key={feedback.kind + feedback.message}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role={feedback.kind === "error" ? "alert" : "status"}
                className={`rounded-xl border-2 px-4 py-3 text-left ${
                  feedback.kind === "success"
                    ? "border-ink bg-mint/70 text-ink"
                    : "border-tomato bg-butter/60 text-ink"
                }`}
              >
                <p className="flex items-start gap-2 font-hand text-xl font-bold leading-snug">
                  {feedback.kind === "success" ? (
                    <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-ink" />
                  ) : (
                    <HelpCircle size={20} className="mt-0.5 shrink-0 text-tomato" />
                  )}
                  <span>{feedback.message}</span>
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pt-1">
            {solved ? (
              <Button onClick={onNext}>Let&apos;s go back!</Button>
            ) : (
              <motion.button
                type="submit"
                disabled={checking || previewMode}
                whileHover={{ rotate: -1.5, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-butter px-6 py-3 font-hand text-2xl font-bold text-ink shadow-[4px_4px_0_#1d2140] disabled:opacity-70"
              >
                {checking && <Loader2 size={20} className="animate-spin" />}
                {checking ? "Checking..." : buttonText}
              </motion.button>
            )}
          </div>

          <p className="border-t border-dashed border-ink/20 pt-3 text-center text-sm leading-relaxed text-ink/75">
            {teaser}
          </p>
        </motion.form>
      </div>
    </div>
  );
}
