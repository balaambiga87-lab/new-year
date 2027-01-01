"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Leaf, Paperclip, Sparkles, Star } from "lucide-react";
import { personal } from "@/config/personal";
import { getImageStyle, shouldBypassImageOptimizer, type NoteContent } from "@/lib/content-types";
import Button from "./Button";

const grain = {
  backgroundImage: "radial-gradient(rgba(29,33,64,.09) 1px, transparent 1px)",
  backgroundSize: "7px 7px",
};

export default function Note({
  onNext,
  content,
  friendName,
}: {
  onNext: () => void;
  content?: NoteContent;
  friendName?: string;
}) {
  const [stage, setStage] = useState<"closed" | "opening" | "open">("closed");
  const openTimerRef = useRef<number | null>(null);
  const opening = stage === "opening";

  const activeName = friendName?.trim() || personal.friendName;
  const heading = content?.heading ?? "Things I probably don't say enough...";
  const closedTitle = content?.closedTitle ?? "Hey you! 👀";
  const closedSubtitle = content?.closedSubtitle ?? "There's a little something waiting for you...";
  const envelopeButtonText = content?.envelopeButtonText ?? "Open your postcard ✨";
  const openButtonText = content?.openButtonText ?? "Open the camera roll";
  const lines = content?.paragraphs?.length ? content.paragraphs : personal.note;
  const closingMessage = content?.closingMessage?.trim() ?? "";

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const triggerOpen = () => {
    if (stage === "closed") setStage("opening");
  };

  return (
    <AnimatePresence mode="wait">
      {stage !== "open" ? (
        <motion.div
          key="card"
          exit={{ opacity: 0, scale: 1.08 }}
          transition={{ duration: 0.5 }}
          className="flex w-full flex-col items-center gap-10"
        >
          <motion.div animate={{ opacity: opening ? 0 : 1 }} className="text-center font-hand text-ink">
            <p className="heading-halo text-5xl font-bold">{closedTitle}</p>
            <p className="mt-2 inline-block rounded-full border border-ink/10 bg-paper/75 px-5 py-1 text-2xl shadow-sm backdrop-blur-sm">
              {closedSubtitle}
            </p>
          </motion.div>

          <motion.div
            role="button"
            tabIndex={0}
            aria-label={`Open envelope for ${activeName}`}
            aria-disabled={opening}
            animate={opening ? { y: 40, rotate: 0 } : { y: [0, -10, 0], rotate: [-5, -3, -5] }}
            transition={opening ? { duration: 0.8 } : { repeat: Infinity, duration: 4 }}
            whileHover={{ scale: 1.03 }}
            onClick={triggerOpen}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerOpen();
              }
            }}
            className="relative aspect-[4/3] w-full max-w-sm cursor-pointer drop-shadow-2xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-tomato"
            style={{ perspective: 1200 }}
          >
            <div className="absolute inset-0 rounded-lg bg-[#a98967]" />

            {/* card that slides out */}
            <motion.div
              className="absolute inset-x-[7%] top-[10%] z-10 flex h-[80%] flex-col items-center rounded bg-[#f7f2e2] pt-3 font-hand text-ink shadow-lg"
              style={grain}
              animate={opening ? { y: "-58%", rotate: 3 } : { y: "0%", rotate: 0 }}
              transition={{ delay: 1.4, duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={() => {
                if (opening && openTimerRef.current === null) {
                  openTimerRef.current = window.setTimeout(() => {
                    openTimerRef.current = null;
                    setStage("open");
                  }, 900);
                }
              }}
            >
              <Sparkles className="text-[#b8903f]" size={28} />
              <p className="text-4xl font-bold text-tomato">for {activeName}</p>
              <p className="text-xl">a few things, on paper</p>
            </motion.div>

            {/* front pocket */}
            <div
              className="absolute inset-0 z-20 rounded-lg bg-[#c4a685]"
              style={{
                ...grain,
                clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)",
              }}
            />
            <div
              className="absolute inset-0 z-20 rounded-b-lg bg-[#bb9b79]"
              style={{
                ...grain,
                clipPath: "polygon(0 100%, 50% 48%, 100% 100%)",
              }}
            />

            {/* flap */}
            <motion.div
              className="absolute inset-x-0 top-0 h-[60%] drop-shadow-md"
              style={{ originY: 0 }}
              initial={{ rotateX: 0, zIndex: 30 }}
              animate={opening ? { rotateX: 180, zIndex: 5 } : { rotateX: 0, zIndex: 30 }}
              transition={{
                rotateX: { delay: 0.5, duration: 1, ease: "easeInOut" },
                zIndex: { delay: 1, duration: 0 },
              }}
            >
              <div
                className="h-full w-full bg-[#cfb393]"
                style={{
                  ...grain,
                  clipPath: "polygon(0 0, 100% 0, 54% 96%, 50% 100%, 46% 96%)",
                }}
              />
            </motion.div>

            {/* wax seal */}
            <motion.div
              className="absolute left-1/2 top-[60%] z-40 -ml-8 -mt-8 grid h-16 w-16 place-items-center rounded-full text-[#5f4315] shadow-lg"
              style={{
                background: "radial-gradient(circle at 35% 30%, #ecd49a, #b8903f 60%, #8f6b28)",
              }}
              animate={
                opening ? { scale: [1, 1.25, 0], rotate: 40, opacity: [1, 1, 0] } : { scale: [1, 1.08, 1] }
              }
              transition={opening ? { duration: 0.6 } : { repeat: Infinity, duration: 2 }}
            >
              <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-[#8f6b28]/70">
                <Leaf size={26} />
              </div>
            </motion.div>

            <Star
              className="absolute -left-4 -top-5 z-40 fill-butter text-ink drop-shadow-[1px_2px_0_rgba(29,33,64,0.2)]"
              size={30}
              strokeWidth={1.8}
            />
            <Sparkles
              className="absolute -bottom-5 -right-3 z-40 fill-mint text-cobalt drop-shadow-[1px_2px_0_rgba(29,33,64,0.2)]"
              size={34}
              strokeWidth={1.8}
            />
          </motion.div>

          <div className="flex flex-col items-center gap-3">
            <motion.div
              aria-hidden
              className="text-tomato drop-shadow-[1px_2px_0_#fdfcf5]"
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 1 }}
            >
              <ArrowUp size={30} strokeWidth={2.5} />
            </motion.div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, rotate: -2 }}
              whileTap={{ scale: 0.94 }}
              disabled={opening}
              onClick={triggerOpen}
              className="rounded-full border-2 border-ink bg-butter px-8 py-3 font-hand text-2xl font-bold text-ink shadow-[4px_4px_0_#1d2140] disabled:cursor-wait disabled:opacity-75"
            >
              {envelopeButtonText}
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="letter"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="flex w-full flex-col items-center gap-8"
        >
          <h2 className="heading-halo text-center font-hand text-4xl font-bold text-ink">{heading}</h2>
          <div className="paper relative w-full max-w-md rotate-1 border border-ink/10 px-8 py-9 font-hand text-2xl leading-9 shadow-2xl">
            <motion.span
              className="absolute -top-5 right-6 text-ink"
              initial={{ y: -80, rotate: 90 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{ delay: 0.5, type: "spring", bounce: 0.6 }}
            >
              <Paperclip size={48} />
            </motion.span>
            {lines.map((line, i) => (
              <motion.p
                key={i}
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                transition={{ delay: 0.8 + i * 1.1, duration: 1, ease: "linear" }}
              >
                {line}
              </motion.p>
            ))}
            {closingMessage && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 + lines.length * 1.1, duration: 0.6 }}
                className="mt-4 border-t border-dashed border-ink/25 pt-3 text-right font-bold text-tomato"
              >
                {closingMessage}
              </motion.p>
            )}
            {content?.imageUrl?.trim() && (
              <div className="relative mt-5 h-48 w-full overflow-hidden rounded-xl border border-ink/15 bg-white">
                <Image
                  src={content.imageUrl}
                  alt="Personal note photo"
                  fill
                  loading="lazy"
                  sizes="(max-width: 768px) 100vw, 448px"
                  unoptimized={shouldBypassImageOptimizer(content.imageUrl)}
                  style={getImageStyle(content.imageAdjust)}
                />
              </div>
            )}
          </div>
          <Button onClick={onNext}>{openButtonText}</Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
