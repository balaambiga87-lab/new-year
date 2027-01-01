"use client";
import { useEffect, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import Background from "@/components/Background";
import Calendar from "@/components/Calendar";
import Note from "@/components/Note";
import Gallery from "@/components/Gallery";
import Song from "@/components/Song";
import type { PublicSiteContent } from "@/lib/content-types";

export default function ScrapbookApp({ initialContent }: { initialContent: PublicSiteContent }) {
  const [step, setStep] = useState(0);
  const next = (n: number) => setStep((s) => Math.max(s, n));
  const { settings, calendar, note, gallery, music, theme } = initialContent;

  // Preload upcoming section images quietly after initial paint so they don't compete with LCP
  useEffect(() => {
    const urls = [
      note.imageUrl,
      ...gallery.items.map((item) => item.imageUrl),
    ].filter((u): u is string => Boolean(u?.trim()));
    const timer = window.setTimeout(() => {
      urls.forEach((url) => {
        const img = new Image();
        img.decoding = "async";
        img.src = url;
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [note.imageUrl, gallery.items]);

  // Smoothly scroll to the newly unlocked section on the next frame
  useEffect(() => {
    if (!step) return;
    const raf = window.requestAnimationFrame(() => {
      document.getElementById(`s${step}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [step]);

  const sectionBackgrounds = [
    theme.calendarBg || undefined,
    theme.noteBg || undefined,
    theme.galleryBg || undefined,
    theme.songBg || undefined,
  ];

  const themeVars = {
    "--lw-theme-bg": theme.backgroundColor,
    "--lw-theme-primary": theme.primaryColor,
    "--lw-theme-accent": theme.accentColor,
    "--lw-theme-paper": theme.paperColor,
    "--lw-theme-ink": theme.textColor,
    color: theme.textColor,
  } as React.CSSProperties;

  const pages = [
    <Calendar key="c" content={calendar} onNext={() => next(1)} />,
    <Note key="n" content={note} friendName={settings.friendName} onNext={() => next(2)} />,
    <Gallery key="g" content={gallery} onNext={() => next(3)} />,
    <Song key="s" content={music} friendName={settings.friendName} />,
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div style={themeVars}>
        <Background theme={theme} />
        <main className="relative z-10">
          {pages.slice(0, step + 1).map((p, i) => (
            <motion.section
              key={i}
              id={`s${i}`}
              initial={i === 0 ? false : { opacity: 0, rotate: 1.2, y: 34 }}
              animate={{ opacity: 1, rotate: 0, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              style={sectionBackgrounds[i] ? { backgroundColor: sectionBackgrounds[i] } : undefined}
              className="flex min-h-screen flex-col items-center justify-center gap-8 px-5 py-16"
            >
              {p}
            </motion.section>
          ))}
        </main>
      </div>
    </MotionConfig>
  );
}
