"use client";
import Image from "next/image";
import { getImageStyle, shouldBypassImageOptimizer, type ThemeContent } from "@/lib/content-types";

const POSTER_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260831_223518_f11bfa03-4e65-47e1-a4a7-30e42a7a8c2f.png&w=1920&q=85";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260831_232706_43757be4-2250-4f09-8cd7-23aebbf147ad.mp4";

export default function Background({ theme }: { theme?: ThemeContent }) {
  const customImage = theme?.backgroundImageUrl?.trim() || "";
  const bgColor = theme?.backgroundColor?.trim() || "#e9f0ea";

  return (
    <div
      aria-hidden="true"
      className="bg-fade-in pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: bgColor }}
    >
      {customImage ? (
        <Image
          src={customImage}
          alt=""
          fill
          priority
          sizes="100vw"
          unoptimized={shouldBypassImageOptimizer(customImage)}
          className="saturate-[0.95] contrast-[1.02]"
          style={getImageStyle(theme?.backgroundImageAdjust)}
        />
      ) : (
        <>
          {/* Prioritized static poster fallback for instant LCP paint and reduced-motion users */}
          <Image
            src={POSTER_URL}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover saturate-[0.9] contrast-[1.02] brightness-[1.02]"
          />

          {/* Ambient looping greenhouse video; preload=metadata avoids starving above-the-fold images */}
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={POSTER_URL}
            className="absolute inset-0 h-full w-full object-cover saturate-[0.9] contrast-[1.02] brightness-[1.02] motion-reduce:hidden"
          >
            <source src={VIDEO_URL} type="video/mp4" />
          </video>
        </>
      )}

      {/* Soft cobalt/cream scrapbook wash to tone down romance and keep ink text crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 68% at 50% 48%, rgba(253, 252, 245, 0.56) 0%, rgba(233, 243, 238, 0.28) 58%, rgba(47, 95, 208, 0.14) 100%)",
        }}
      />

      {/* Subtle cool tint so the botanical greens sit playfully with mint, cobalt, and butter */}
      <div className="absolute inset-0 bg-mint/10 mix-blend-multiply" />

      {/* Delicate sketchbook dot-grid texture for a handcrafted scrapbook feel */}
      <div className="scrapbook-dots absolute inset-0" />
    </div>
  );
}
