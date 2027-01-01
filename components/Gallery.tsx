"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import NextImage from "next/image";
import { Loader2, Music } from "lucide-react";
import { personal } from "@/config/personal";
import {
  DEFAULT_BOUQUET_ADJUSTMENTS,
  DEFAULT_IMAGE_ADJUSTMENTS,
  getImageStyle,
  shouldBypassImageOptimizer,
  type GalleryContent,
  type GalleryItem,
} from "@/lib/content-types";

type SlideItem = {
  id: string;
  bg: string;
  dark?: 1;
  rays?: 1;
  yarn: string;
  cells: [number, number, number, number];
  tie: [number, number];
  word: string;
  label: string;
  head: [string, string, string];
  line: string;
  made: string;
};

type Geom = {
  x: number;
  y: number;
  ih: number;
  iw: number;
  k: number;
  tx: number;
  ty: number;
  R: number;
};

type Petal = {
  x: number;
  y: number;
  s: number;
  a?: number;
  c: number;
  rx?: number;
  ry?: number;
  rz?: number;
  blur?: number;
  bend?: number;
  pv?: number;
  ao?: number;
  tone?: number;
};

type WordCanvas = HTMLCanvasElement & { inner: number; wide: number };

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&display=swap";

const LOOPWELL_CSS = `
.loopwell-root{--u:1px;--ink:#fff3e6;--plum:#4a2f3a;--rose:#b04a60;--cream:#f3e6cf;position:relative;width:calc(100% + 2.5rem);margin:-4rem -1.25rem;background:var(--cream);font-family:"Instrument Sans",sans-serif;font-weight:500;color:var(--plum);-webkit-font-smoothing:antialiased}
.loopwell-root.is-stage{height:100vh;height:100svh;overflow:hidden;overflow:clip}
.loopwell-root.is-grid{min-height:100vh;min-height:100svh;overflow-x:hidden;background:transparent}
.loopwell-root *,.loopwell-root *::before,.loopwell-root *::after{box-sizing:border-box;margin:0;padding:0}
.loopwell-root a,.loopwell-root button{color:inherit;text-decoration:none;background:none;border:0;font:inherit;cursor:pointer}
.loopwell-root a:focus-visible,.loopwell-root button:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:4px}
.loopwell-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.loopwell-root .loopwell-main{display:block;width:100%;height:100%}
.loopwell-root .stage{position:relative;width:100%;height:100vh;height:100svh;overflow:hidden;overflow:clip}
.loopwell-root .hero{position:absolute;inset:0;will-change:transform;color:var(--ink);touch-action:pan-y;user-select:none;-webkit-user-select:none}
/* always-on cover: without it Chrome on Windows swaps display modes when a text layer leaves, and stalls 0.3s */
.loopwell-root .stage::after{content:"";position:absolute;inset:0;z-index:5;background:rgba(74,47,58,.004);will-change:transform;pointer-events:none}
.loopwell-root .ui{position:absolute;inset:0}
.loopwell-root .hero .ui{opacity:0}
.loopwell-root .stage-hint{position:absolute;left:50%;top:max(16px,calc(var(--u)*26));transform:translateX(-50%);width:min(92%,960px);font-family:Newsreader,serif;font-weight:600;font-size:clamp(20px,calc(var(--u)*30),32px);letter-spacing:.06em;line-height:1.15;text-transform:uppercase;text-align:center;opacity:.96;pointer-events:none;z-index:3}
.loopwell-root .label{font-size:max(11px,calc(var(--u)*13));letter-spacing:.2em;line-height:1.2;white-space:nowrap}
.loopwell-root .copy{position:absolute;left:calc(var(--u)*58);top:50%;transform:translateY(-50%);width:min(36vw,460px);display:flex;flex-direction:column;align-items:flex-start;pointer-events:none;z-index:3}
.loopwell-root .nw-line{display:none;font-family:Newsreader,serif;font-style:italic;font-weight:500;font-size:clamp(32px,calc(var(--u)*48),54px);line-height:1.15;letter-spacing:-.02em;text-wrap:balance;will-change:transform,opacity}
.loopwell-root .foot{position:absolute;left:calc(var(--u)*58);right:calc(var(--u)*56);bottom:max(36px,calc(var(--u)*47));height:0;display:flex;align-items:center;justify-content:space-between;z-index:4}
.loopwell-root .count{font-size:max(12px,calc(var(--u)*17));letter-spacing:.08em;white-space:nowrap}
.loopwell-root .count i{font-family:Newsreader,serif;font-weight:600;font-size:1.42em;letter-spacing:0;margin-right:.25em}
.loopwell-root .arrows{position:absolute;left:49.8%;transform:translateX(-50%);display:flex}
.loopwell-root .arrows button{width:max(38px,calc(var(--u)*51));height:max(36px,calc(var(--u)*44));display:grid;place-items:center}
.loopwell-root .arrows svg{width:max(22px,calc(var(--u)*29));height:12px;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
.loopwell-root .arrows button:first-child:hover svg{transform:translateX(-4px)}
.loopwell-root .arrows button:last-child:hover svg{transform:translateX(4px)}
.loopwell-root .foot-right{display:flex;align-items:center;gap:14px}
.loopwell-root .all-btn{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:max(11px,calc(var(--u)*13));letter-spacing:.14em;padding:9px 16px;border-radius:999px;border:1px solid currentColor;opacity:.94;transition:opacity .2s ease,transform .2s ease;white-space:nowrap}
.loopwell-root .all-btn:hover{opacity:1;transform:translateY(-1px)}
.loopwell-root svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.loopwell-root.tall .stage-hint{top:16px;font-size:clamp(16px,4.6vw,22px);letter-spacing:.04em;line-height:1.2;width:92%}
.loopwell-root.tall .copy{left:20px;right:20px;top:auto;bottom:76px;transform:none;width:auto}
.loopwell-root.tall .nw-line{font-size:clamp(22px,6.2vw,30px);line-height:1.18}
.loopwell-root.tall .foot{left:18px;right:18px;bottom:34px}
.loopwell-root.tall .count{font-size:max(12px,calc(var(--u)*13))}
.loopwell-root.tall .all-btn{font-size:11px;letter-spacing:.08em;padding:6px 11px}
.loopwell-root.narrow .arrows{left:43%}
@media (max-width:420px){.loopwell-root.narrow .arrows{left:40%}}
/* ---------- interactive bouquet hit-area & photo/description reveal ---------- */
.loopwell-root .lw-hit{position:absolute;z-index:1;background:transparent;border:0;cursor:pointer;border-radius:999px;touch-action:pan-y}
.loopwell-root .lw-hit:focus-visible{outline:2px dashed currentColor;outline-offset:6px;border-radius:28px}
.loopwell-root .lw-panel{position:absolute;left:47%;right:calc(var(--u)*56);top:50%;z-index:3;transform:translateY(-50%);color:var(--lw-ink,var(--ink));pointer-events:none;opacity:0;visibility:hidden;will-change:transform,opacity}
.loopwell-root .lw-panel-card{position:relative;display:flex;flex-direction:column;width:100%;max-width:540px;max-height:calc(100svh - 216px);margin-left:auto;border-radius:22px;overflow:hidden;background:var(--lw-card-bg,rgba(255,248,238,.94));border:1px solid var(--lw-card-border,rgba(255,243,230,.32));box-shadow:0 24px 60px -26px var(--lw-card-shadow,rgba(32,12,20,.45));backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.loopwell-root .lw-next-photo-wrap{display:flex;justify-content:center;width:100%;max-width:540px;margin-left:auto;margin-top:14px}
.loopwell-root .lw-next-photo-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 24px;border-radius:999px;border:1.5px solid currentColor;font-family:"Instrument Sans",sans-serif;font-weight:600;font-size:max(11.5px,calc(var(--u)*13));letter-spacing:.16em;text-transform:uppercase;background:rgba(255,255,255,.16);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 12px 28px -18px rgba(28,8,16,.5);opacity:.96;transition:opacity .2s ease,transform .2s ease,background .2s ease;white-space:nowrap}
.loopwell-root .lw-next-photo-btn:hover{opacity:1;transform:translateY(-2px);background:rgba(255,255,255,.28)}
.loopwell-root .lw-close{position:absolute;top:12px;right:12px;z-index:2;display:grid;place-items:center;width:36px;height:36px;border-radius:999px;border:1px solid rgba(74,47,58,.28);background:rgba(255,248,238,.88);color:var(--plum);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:.9;transition:opacity .2s ease,transform .25s cubic-bezier(.2,.8,.2,1);flex:none}
.loopwell-root .lw-close:hover{opacity:1;transform:rotate(90deg)}
.loopwell-root .lw-close svg{width:14px;height:14px}
.loopwell-root .lw-panel-body{display:flex;flex-direction:column;flex:1;min-height:0;overflow-y:auto}
.loopwell-root .lw-photo-mat{position:relative;display:block;width:100%;aspect-ratio:4/3;max-height:min(45svh,380px);padding:0;overflow:hidden;background:rgba(255,250,242,.96);flex:none}
.loopwell-root .lw-photo-loader{position:absolute;inset:0;z-index:1;display:grid;place-items:center;background:rgba(255,250,242,.65);color:var(--plum);pointer-events:none}
.loopwell-root .lw-photo-mat img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 45%;border-radius:0}
.loopwell-root .lw-detail{display:flex;flex-direction:column}
.loopwell-root .lw-desc{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:clamp(12px,1.8vh,18px) clamp(16px,2.4vw,24px);border-top:1px solid var(--lw-card-border,rgba(255,243,230,.24))}
.loopwell-root .lw-desc-word{font-family:Newsreader,serif;font-style:italic;font-weight:400;font-size:clamp(26px,calc(var(--u)*36),36px);line-height:1.05;letter-spacing:-.02em}
.loopwell-root .lw-desc-text{font-family:Newsreader,serif;font-weight:400;font-size:clamp(15px,calc(var(--u)*19),19px);line-height:1.35;letter-spacing:-.005em;max-width:44ch;opacity:.92}
.loopwell-root .lw-all-btn{display:none;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1.5px solid currentColor;font-family:"Instrument Sans",sans-serif;font-weight:600;font-size:max(11px,calc(var(--u)*11.5));letter-spacing:.11em;background:rgba(255,255,255,.16);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:.95;transition:opacity .2s ease,transform .2s ease,background .2s ease;white-space:nowrap}
.loopwell-root .lw-all-btn:hover{opacity:1;transform:translateY(-1px);background:rgba(255,255,255,.28)}
.loopwell-root .lw-panel-nav{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:clamp(8px,1.3vh,12px) clamp(16px,2.4vw,24px);border-top:1px solid var(--lw-card-border,rgba(255,243,230,.24))}
.loopwell-root .lw-nav-btn{display:inline-flex;align-items:center;gap:.55em;font-weight:600;font-size:max(11px,calc(var(--u)*12.5));letter-spacing:.18em;text-transform:uppercase;padding:6px 0;opacity:.88;transition:opacity .2s ease,transform .25s cubic-bezier(.2,.8,.2,1);white-space:nowrap}
.loopwell-root .lw-nav-btn:hover{opacity:1}
.loopwell-root .lw-nav-btn[data-dir="-1"]:hover{transform:translateX(-3px)}
.loopwell-root .lw-nav-btn[data-dir="1"]:hover{transform:translateX(3px)}
.loopwell-root .lw-nav-btn svg{width:20px;height:11px}
.loopwell-root .lw-panel-count{font-size:max(11px,calc(var(--u)*13));letter-spacing:.1em;white-space:nowrap;opacity:.85}
.loopwell-root .lw-panel-count i{font-family:Newsreader,serif;font-weight:600;font-size:1.35em;font-style:italic;letter-spacing:0;margin-right:.2em}
.loopwell-root.tall .lw-panel{left:14px;right:14px;top:auto;bottom:68px;transform:none;max-height:62svh}
.loopwell-root.tall .lw-panel-card{margin:0 auto;max-width:420px;max-height:46svh;border-radius:18px}
.loopwell-root.tall .lw-next-photo-wrap{margin:10px auto 0;max-width:420px}
.loopwell-root.tall .lw-next-photo-btn{padding:8px 18px;font-size:11px;letter-spacing:.14em}
.loopwell-root.tall .lw-close{top:8px;right:8px;width:30px;height:30px}
.loopwell-root.tall .lw-photo-mat{padding:0;max-height:28svh}
.loopwell-root.tall .lw-photo-mat img{width:100%;height:100%;max-height:none;object-fit:cover;object-position:center 45%}
.loopwell-root.tall .lw-desc{padding:10px 14px;gap:2px}
.loopwell-root.tall .lw-desc-word{font-size:22px}
.loopwell-root.tall .lw-desc-text{font-size:14px;line-height:1.28}
.loopwell-root.tall .lw-panel-nav{padding:6px 14px}
/* ---------- All Photos grid & lightbox ---------- */
.loopwell-grid-wrap{display:flex;flex-direction:column;justify-content:space-between;min-height:100vh;min-height:100svh;width:100%;max-width:1280px;margin:0 auto;padding:clamp(16px,2.4vh,28px) clamp(18px,3.5vw,44px);gap:clamp(12px,2vh,22px)}
.loopwell-grid-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px}
.loopwell-grid-bar>button{justify-self:start}
.loopwell-grid-hint{font-family:Newsreader,serif;font-style:italic;font-weight:400;font-size:clamp(16px,1.5vw,21px);line-height:1.25;color:var(--plum);text-align:center;justify-self:center;padding:6px 18px;border-radius:999px;background:rgba(253,252,245,.76);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 20px -14px rgba(29,33,64,.35);white-space:nowrap}
@media (max-width:680px){.loopwell-grid-bar{display:flex;flex-direction:column;align-items:center;gap:10px}.loopwell-grid-bar>button{justify-self:center}}
.loopwell-grid-btn{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:12px;letter-spacing:.15em;text-transform:uppercase;color:var(--plum);padding:10px 18px;border-radius:999px;border:1.5px solid rgba(74,47,58,.42);background:rgba(253,252,245,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:background .2s ease,border-color .2s ease,transform .2s ease;white-space:nowrap}
.loopwell-grid-btn:hover{background:rgba(253,252,245,.96);border-color:var(--plum);transform:translateY(-1px)}
.loopwell-grid-btn.primary{background:var(--plum);color:var(--ink);border-color:var(--plum);box-shadow:0 10px 24px -14px rgba(74,47,58,.65)}
.loopwell-grid-btn.primary:hover{background:#3a232d}
.loopwell-grid-btn svg{width:14px;height:14px;flex:none}
.loopwell-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(16px,2.4vw,26px);width:100%;flex:1;align-content:center}
@media (max-width:960px){.loopwell-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.loopwell-grid{grid-template-columns:minmax(0,1fr)}}
.loopwell-grid-card{display:flex;flex-direction:column;align-items:stretch;width:100%;border-radius:20px;overflow:hidden;background:rgba(253,252,245,.92);border:1px solid rgba(74,47,58,.14);box-shadow:0 16px 38px -22px rgba(29,33,64,.38);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);text-align:center;transition:transform .28s cubic-bezier(.2,.8,.2,1),box-shadow .28s ease}
.loopwell-grid-card:hover{transform:translateY(-4px);box-shadow:0 24px 44px -22px rgba(29,33,64,.48)}
.loopwell-grid-img-wrap{position:relative;display:block;width:100%;aspect-ratio:4/3;max-height:30vh;padding:0;background:rgba(255,252,246,.95);overflow:hidden}
.loopwell-grid-img-wrap img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 45%}
.loopwell-grid-meta{display:flex;flex-direction:column;align-items:center;gap:4px;padding:clamp(11px,1.5vh,16px) clamp(14px,1.8vw,20px);border-top:1px solid rgba(74,47,58,.1)}
.loopwell-grid-name{font-family:Newsreader,serif;font-style:italic;font-size:clamp(21px,1.8vw,26px);color:var(--plum);line-height:1.1}
.loopwell-grid-desc{font-family:Newsreader,serif;font-size:clamp(14px,1.15vw,16px);line-height:1.35;color:rgba(74,47,58,.82);max-width:34ch}
.loopwell-grid-foot{display:flex;justify-content:center;align-items:center;padding-top:clamp(4px,1vh,10px)}
.loopwell-lb{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:clamp(16px,4vw,36px);background:rgba(42,24,32,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.loopwell-lb-card{position:relative;display:flex;flex-direction:column;width:100%;max-width:580px;max-height:90svh;overflow-y:auto;border-radius:24px;background:var(--cream);color:var(--plum);box-shadow:0 30px 70px -24px rgba(0,0,0,.55)}
.loopwell-lb-img-wrap{position:relative;display:block;width:100%;aspect-ratio:4/3;max-height:min(56svh,460px);padding:0;overflow:hidden;border-radius:24px 24px 0 0;background:rgba(255,252,246,.98)}
.loopwell-lb-img-wrap img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 45%;border-radius:0}
.loopwell-lb-info{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:clamp(16px,2.4vh,24px) clamp(18px,3vw,28px);border-top:1px solid rgba(74,47,58,.12)}
.loopwell-lb-word{font-family:Newsreader,serif;font-style:italic;font-size:clamp(28px,3vw,40px);line-height:1.02;letter-spacing:-.02em}
.loopwell-lb-desc{font-family:Newsreader,serif;font-size:clamp(17px,1.7vw,22px);line-height:1.35;max-width:44ch}
.loopwell-lb-thumb{display:block;width:auto;max-width:100%;max-height:120px;object-fit:contain;border-radius:10px;border:1px solid rgba(74,47,58,.14);background:#fff;padding:6px}
.loopwell-lb-close{position:absolute;top:14px;right:14px;z-index:2;display:grid;place-items:center;width:38px;height:38px;border-radius:999px;border:1px solid rgba(74,47,58,.38);color:var(--plum);background:rgba(255,248,238,.92);transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.loopwell-lb-close:hover{transform:rotate(90deg)}
.loopwell-lb-close svg{width:14px;height:14px}
@media (prefers-reduced-motion:reduce){.loopwell-root .arrows svg,.loopwell-root .lw-close,.loopwell-root .lw-nav-btn,.loopwell-grid-card,.loopwell-lb-close{transition:none}}
`;

const SRC: Record<string, string> = {
  rose: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_421649b1-a9ad-4cfa-a2c7-94474fb7b47e.png&w=1100&q=85",
  tulip:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_c542117f-f914-430e-9d66-11600656d5b5.png&w=1100&q=85",
  daisy:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_1c513949-f2c8-4fa0-9a41-434263dfff57.png&w=1100&q=85",
  lavender:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064050_33fee120-0ace-4779-87b0-54b09fe7222e.png&w=1100&q=85",
  sunflower:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064053_f629d2e0-9eb5-4076-8485-8118281f1414.png&w=1100&q=85",
  bluebell:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064052_72fc4098-edd5-480d-a1ca-a060ea8e29c0.png&w=1100&q=85",
  petals:
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_54b177d1-366b-41a8-ba7b-2d6ddfffe44f.png&w=1600&q=85",
  big: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_f03bcdcf-77ec-44fe-b959-6f65a074b8d6.png&w=1600&q=85",
  knit: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_59d0524d-6ae6-4775-b419-e06b74199218.png&w=512&q=85",
};

const CREAM = "#fff3e6";
const INK = "#4a2f3a";
const PAPER = "#f3e6cf";

const NEW_YEAR_LINES = [
  "A new year, a fresh little beginning...",
  "May your days bloom with happiness.",
  "May your dreams find their way to you.",
  "May laughter follow you everywhere.",
  "May every little moment become a beautiful memory.",
  "And may this year bring you endless reasons to smile. ✨",
] as const;

// tie = where the bow sits in the image
const SLIDES: SlideItem[] = [
  { id: "rose", bg: "#a63c51", dark: 1, yarn: "#c02a4e", cells: [0, 1, 2, 3], tie: [0.492, 0.69], word: "Roses", label: "CROCHET ROSES", head: ["MADE", "TO BE", "kept."], line: "A bouquet that never needs water.", made: "Nine roses in cotton yarn" },
  { id: "tulip", bg: "#f7d3d2", yarn: "#ec8fa4", cells: [4, 5, 4, 2], tie: [0.508, 0.685], word: "Tulips", label: "CROCHET TULIPS", head: ["SPRING", "ALL", "year."], line: "Soft stems that open every day.", made: "Five tulips in cotton yarn" },
  { id: "daisy", bg: "#f3e6cf", yarn: "#aebb90", cells: [6, 7, 6, 7], tie: [0.484, 0.69], word: "Daisies", label: "CROCHET DAISIES", head: ["SUNDAY", "IN A", "stitch."], line: "Five daisies for slow mornings.", made: "Five daisies in cotton yarn" },
  { id: "lavender", bg: "#7568a2", dark: 1, rays: 1, yarn: "#c4aef0", cells: [8, 9, 8, 9], tie: [0.497, 0.705], word: "Lavender", label: "CROCHET LAVENDER", head: ["A CALM", "TO", "hold."], line: "A quiet violet, worked by hand.", made: "Tall stems in cotton yarn" },
  { id: "sunflower", bg: "#f0d9a0", yarn: "#e3a433", cells: [10, 10, 10, 10], tie: [0.507, 0.695], word: "Sunny", label: "CROCHET SUNFLOWERS", head: ["LIGHT", "ALL", "winter."], line: "Three suns for a north window.", made: "Three blooms in cotton yarn" },
  { id: "bluebell", bg: "#c5cfea", yarn: "#6a92e0", cells: [11, 11, 11, 11], tie: [0.43, 0.69], word: "Bluebells", label: "CROCHET BLUEBELLS", head: ["A WOOD", "IN", "blue."], line: "Small bells from a shaded path.", made: "Eight bells in cotton yarn" },
];

const REST: [number, number, number][] = [
  [0.111, 0.222, 58],
  [0.247, 0.548, 62],
  [0.826, 0.522, 64],
  [0.702, 0.845, 60],
  [0.915, 0.735, 44],
];

/* ---------- maths ---------- */
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const io = (t: number) => t * t * (3 - 2 * t);
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const glide = (t: number) => 1 - (1 - t ** 1.6) ** 3; // soft start, long settle
const outQuint = (t: number) => 1 - (1 - t) ** 5;
const inQuad = (t: number) => t * t;
const hex = (h: string): [number, number, number] => [
  parseInt(h.substr(1, 2), 16) / 255,
  parseInt(h.substr(3, 2), 16) / 255,
  parseInt(h.substr(5, 2), 16) / 255,
];
const mix3 = (a: number[], b: number[], t: number): [number, number, number] => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
const css = (c: number[]) => "rgb(" + c.map((v) => Math.round(v * 255)).join(",") + ")";
const rng = (s: number) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- WebGL stage ---------- */
const HEAD = "#version 300 es\nprecision highp float;\n";
const BLUR = `
vec4 tap(sampler2D t, vec2 uv, float r, vec2 lo, vec2 hi){
  if(r<.0015) return texture(t,uv);
  float lod=log2(max(1.,r*float(textureSize(t,0).x)*.42)); vec4 s=vec4(0.);
  for(int i=0;i<16;i++){float a=float(i)*2.39996; float q=sqrt((float(i)+.5)/16.); s+=textureLod(t,clamp(uv+r*q*vec2(cos(a),sin(a)),lo,hi),lod);}
  return s/16.;
}
vec4 clean(vec4 c){float a=max(0.,(c.a-.05)/.95); return vec4(c.rgb*(c.a>.001?a/c.a:0.),a);}`;
const FULL =
  HEAD +
  `out vec2 p;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1);p=vec2(v.x,1.-v.y);gl_Position=vec4(v*2.-1.,0.,1.);}`;
const PROG: Record<string, [string, string]> = {
  bg: [
    FULL,
    HEAD +
      `in vec2 p;out vec4 o;uniform vec2 res;uniform vec3 a,b;uniform vec4 wipe;uniform float rays,rayA,vig,wide;
  float ray(vec2 d,float w){float an=atan(d.y,d.x)+w;float r=pow(.5+.5*sin(an*16.),5.);return r*smoothstep(.02,.22,length(d))*smoothstep(1.1,.2,length(d));}
  void main(){vec2 q=p*res;float d=distance(q,wipe.xy);vec3 c=a;
    vec3 rim=mix(a,b,.55);
    if(wipe.z>0.){c=mix(c,rim,smoothstep(1.,-1.,d-wipe.z-wipe.w));c=mix(c,b,smoothstep(1.,-1.,d-wipe.z));}
    vec2 e=(p-vec2(.5,.42))*vec2(res.x/res.y,1.);
    float g=length(e*vec2(wide,1.));
    c*=1.+vig*(.03-.14*smoothstep(.25,1.05,g));
    c+=rays*ray(e,rayA)*.13;
    float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
    o=vec4(c+(n-.5)/255.,1.);}`,
  ],
  spr: [
    HEAD +
      `uniform vec2 res,pos,size;uniform float rot;uniform vec4 uvr;out vec2 uv;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1);uv=uvr.xy+uvr.zw*v;vec2 q=(v-.5)*size;float c=cos(rot),s=sin(rot);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+pos;gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);}`,
    HEAD +
      `in vec2 uv;out vec4 o;uniform sampler2D t;uniform float alpha,blur,spread,raw;uniform vec4 tint;` +
      BLUR +
      `
  void main(){vec4 c;
    if(spread>.0005){c=vec4(0.);for(int i=0;i<5;i++){float a=float(i)*1.2566+.4;vec2 d=vec2(cos(a),sin(a)*.8)*spread*(.6+.4*float(i%3));vec2 u=uv+d;vec4 s=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.):tap(t,u,blur,vec2(0.),vec2(1.));c+=clean(s);}c/=5.;}
    else {c=tap(t,uv,blur,vec2(0.),vec2(1.));if(raw<.5)c=clean(c);}
    if(tint.a>.5)c=vec4(tint.rgb*c.a,c.a);
    o=c*alpha;}`,
  ],
  shd: [
    HEAD +
      `uniform vec2 res,pos,size;out vec2 u;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=v;vec2 q=v*size+pos;gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);}`,
    HEAD +
      `in vec2 u;out vec4 o;uniform vec4 col;void main(){float d=length(u);float a=col.a*pow(max(0.,1.-d),1.7);o=vec4(col.rgb*a,a);}`,
  ],
  pet: [
    HEAD +
      `layout(location=0) in vec2 g;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;
  uniform vec2 res;out vec2 uv;out vec3 n;flat out vec4 cell;flat out vec4 fx;
  void main(){vec2 l=g-.5;float bend=i3.x;vec2 pv=vec2(0.,i3.y);
    vec3 q=vec3(l+pv,0.);q.z=bend*(l.x*l.x*1.4+(l.y+.5)*(l.y+.5)*-.55);
    vec3 m=normalize(vec3(-bend*2.8*l.x,bend*1.1*(l.y+.5),1.));
    vec3 c=cos(i1.xyz),s=sin(i1.xyz);
    mat3 X=mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x),Y=mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y),Z=mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);
    mat3 R=Z*Y*X;q=R*q*i0.z;n=R*m;float per=1./(1.-q.z/1800.);vec2 w=i0.xy+q.xy*per;
    uv=i2.xy+i2.zw*g;cell=i2;fx=vec4(i0.w,i1.w,i3.z,i3.w);gl_Position=vec4(w.x/res.x*2.-1.,1.-w.y/res.y*2.,0.,1.);}`,
    HEAD +
      `in vec2 uv;in vec3 n;flat in vec4 cell;flat in vec4 fx;out vec4 o;uniform sampler2D t;` +
      BLUR +
      `
  void main(){vec4 c=clean(tap(t,uv,fx.y,cell.xy,cell.xy+cell.zw));vec3 m=normalize(n);
    float l=dot(gl_FrontFacing==(m.z>0.)?m:-m,normalize(vec3(-.35,-.6,.75)));
    float v=(uv.y-cell.y)/cell.w;float ao=mix(1.,smoothstep(1.,.25,v)*.5+.5,fx.z);
    c.rgb*=(.9+.16*abs(l))*ao*(m.z<0.?.95:1.)*fx.w;o=c*fx.x;}`,
  ],
  rib: [
    HEAD +
      `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 res;out vec4 v;out float dz;void main(){v=vec4(a.zw,b.xy);dz=b.z;gl_Position=vec4(a.x/res.x*2.-1.,1.-a.y/res.y*2.,0.,1.);}`,
    HEAD +
      `in vec4 v;in float dz;out vec4 o;uniform sampler2D t;uniform vec3 col;uniform float side,alpha;
  void main(){if(dz*side<0.)discard;vec3 k=texture(t,vec2(v.x,v.y*.198+.131)).rgb/vec3(.93,.85,.66);
    float e=smoothstep(0.,.07,v.y)*smoothstep(1.,.93,v.y);float sh=v.z;float kn=dot(k,vec3(.333));
    float edge=.72+.28*smoothstep(0.,.2,v.y)*smoothstep(1.,.8,v.y);
    float a=e*alpha*v.w;o=vec4(col*mix(1.,pow(kn,2.2),.85)*sh*edge*a,a);}`,
  ],
};

class Stage {
  c: HTMLCanvasElement;
  gl: WebGL2RenderingContext | null;
  p: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {};
  empty: WebGLVertexArrayObject | null = null;
  count = 0;
  inst = new Float32Array(16 * 260);
  vaoP: WebGLVertexArrayObject | null = null;
  bufI: WebGLBuffer | null = null;
  rn = 260;
  rib: Float32Array;
  vaoR: WebGLVertexArrayObject | null = null;
  bufR: WebGLBuffer | null = null;
  tex: Record<string, WebGLTexture | null> = {};
  w = 0;
  h = 0;
  fw = 0;
  fh = 0;
  fbo: WebGLFramebuffer | null = null;
  oy = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas;
    this.rib = new Float32Array(this.rn * 2 * 8);
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    }));
    if (!gl) return;
    for (const k in PROG) {
      const p = gl.createProgram();
      if (!p) throw new Error("Failed to create program: " + k);
      PROG[k].forEach((s, i) => {
        const o = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        if (!o) throw new Error("Failed to create shader: " + k);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) {
          throw new Error(k + ": " + gl.getShaderInfoLog(o));
        }
        gl.attachShader(p, o);
      });
      gl.linkProgram(p);
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(p, i);
        if (a) u[a.name] = gl.getUniformLocation(p, a.name);
      }
      this.p[k] = { p, u };
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.empty = gl.createVertexArray();
    // petals: one bent grid, many instances
    const N = 8;
    const g: number[] = [];
    const ix: number[] = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) g.push(x / N, y / N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const a = y * (N + 1) + x;
        ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    }
    this.count = ix.length;
    this.vaoP = gl.createVertexArray();
    gl.bindVertexArray(this.vaoP);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    this.bufI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufI);
    gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 64, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    // ribbon strip
    this.vaoR = gl.createVertexArray();
    gl.bindVertexArray(this.vaoR);
    this.bufR = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR);
    gl.bufferData(gl.ARRAY_BUFFER, this.rib.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
  }

  load(images: Record<string, HTMLImageElement>, wordCanvas: Record<string, WordCanvas>) {
    const gl = this.gl;
    if (!gl) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const up = (k: string, src: TexImageSource) => {
      const t = (this.tex[k] = gl.createTexture());
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      const w = k === "knit" ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    };
    for (const k in images) up(k, images[k]);
    for (const k in wordCanvas) up("w_" + k, wordCanvas[k]);
  }

  size(w: number, h: number, d: number) {
    this.w = w;
    this.h = h;
    const W = Math.round(w * d);
    const H = Math.round(h * d);
    if (this.c.width !== W || this.c.height !== H) {
      this.c.width = W;
      this.c.height = H;
      if (this.fbo) this.makeFbo();
      if (this.gl) {
        const paper = hex(PAPER);
        this.gl.clearColor(paper[0], paper[1], paper[2], 1);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      }
    }
  }

  makeFbo() {
    const gl = this.gl;
    if (!gl) return;
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo);
      gl.deleteTexture(this.tex.fbo || null);
    }
    const t = (this.tex.fbo = gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, t);
    this.fw = (this.c.width * 0.7) | 0;
    this.fh = (this.c.height * 0.7) | 0;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.fw, this.fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  dropFbo() {
    if (!this.gl) return;
    if (this.fbo) {
      this.gl.deleteFramebuffer(this.fbo);
      this.gl.deleteTexture(this.tex.fbo || null);
      this.fbo = null;
    }
  }

  begin() {
    if (!this.gl) return;
    this.gl.viewport(0, this.oy || 0, this.c.width, this.c.height);
  }

  use(k: string, tex?: string) {
    const gl = this.gl!;
    const { p, u } = this.p[k];
    gl.useProgram(p);
    if (u.res) gl.uniform2f(u.res, this.w, this.h);
    if (tex) gl.bindTexture(gl.TEXTURE_2D, this.tex[tex] || null);
    return u;
  }

  bg(a: number[], b: number[], wipe: number[], rays: number, rayA: number, vig: number) {
    const gl = this.gl;
    if (!gl) return;
    const u = this.use("bg");
    gl.uniform3fv(u.a, a);
    gl.uniform3fv(u.b, b);
    gl.uniform4fv(u.wipe, wipe);
    gl.uniform1f(u.rays, rays);
    gl.uniform1f(u.rayA, rayA);
    gl.uniform1f(u.vig, vig);
    gl.uniform1f(u.wide, this.w > this.h ? 0.75 : 1);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  sprite(
    tex: string,
    x: number,
    y: number,
    w: number,
    h: number,
    o: { rot?: number; uv?: number[]; alpha?: number; blur?: number; spread?: number; raw?: boolean; tint?: number[] } = {}
  ) {
    const gl = this.gl;
    if (!gl || (o.alpha ?? 1) < 0.003) return;
    const u = this.use("spr", tex);
    gl.uniform2f(u.pos, x, y);
    gl.uniform2f(u.size, w, h);
    gl.uniform1f(u.rot, o.rot || 0);
    gl.uniform4fv(u.uvr, o.uv || [0, 0, 1, 1]);
    gl.uniform1f(u.alpha, o.alpha ?? 1);
    gl.uniform1f(u.blur, o.blur || 0);
    gl.uniform1f(u.spread, o.spread || 0);
    gl.uniform1f(u.raw, o.raw ? 1 : 0);
    gl.uniform4fv(u.tint, o.tint ? [...o.tint, 1] : [0, 0, 0, 0]);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  shadow(x: number, y: number, w: number, h: number, col: number[], a: number) {
    const gl = this.gl;
    if (!gl || a < 0.003) return;
    const u = this.use("shd");
    gl.uniform2f(u.pos, x, y);
    gl.uniform2f(u.size, w, h);
    gl.uniform4f(u.col, col[0], col[1], col[2], a);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // petal: x,y,size,alpha, rx,ry,rz, blur(uv of sheet), cell, bend, pivot, ao, tone
  petals(list: Petal[], sheet = "petals") {
    const gl = this.gl;
    const n = Math.min(list.length, 260);
    if (!gl || !n) return;
    const I = this.inst;
    const cols = sheet === "big" ? 2 : 4;
    const rows = sheet === "big" ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      const o = i * 16;
      I[o] = p.x;
      I[o + 1] = p.y;
      I[o + 2] = p.s;
      I[o + 3] = p.a ?? 1;
      I[o + 4] = p.rx || 0;
      I[o + 5] = p.ry || 0;
      I[o + 6] = p.rz || 0;
      I[o + 7] = p.blur || 0;
      I[o + 8] = (p.c % cols) / cols;
      I[o + 9] = Math.floor(p.c / cols) / rows;
      I[o + 10] = 1 / cols;
      I[o + 11] = 1 / rows;
      I[o + 12] = p.bend ?? 0.5;
      I[o + 13] = p.pv || 0;
      I[o + 14] = p.ao || 0;
      I[o + 15] = p.tone ?? 1;
    }
    this.use("pet", sheet);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufI);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, I, 0, n * 16);
    gl.bindVertexArray(this.vaoP);
    gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0, n);
  }

  // ribbon: points [x,y,depth]; drawn once behind and once in front of the bouquet
  ribbonBuild(pts: number[][], width: number) {
    const gl = this.gl;
    if (!gl) return;
    const R = this.rib;
    const n = this.rn;
    let len = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1]);
      const taper = Math.min(1, i / 5, (n - 1 - i) / 5);
      const tw = 0.86 + 0.14 * Math.sin(p[3] * 2 + 0.6);
      const w = width * 0.5 * tw;
      const sh = (0.86 + 0.16 * clamp(p[2] * 0.5 + 0.5)) * (0.95 + 0.08 * Math.sin(p[3] * 3));
      for (let s = 0; s < 2; s++) {
        const o = (i * 2 + s) * 8;
        const k = s ? 1 : -1;
        R[o] = p[0] - ty * w * k;
        R[o + 1] = p[1] + tx * w * k;
        R[o + 2] = len / (width * 5.05);
        R[o + 3] = s;
        R[o + 4] = sh;
        R[o + 5] = taper;
        R[o + 6] = p[2];
        R[o + 7] = 0;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, R);
  }

  ribbon(side: number, col: number[], alpha: number) {
    const gl = this.gl;
    if (!gl || alpha < 0.003) return;
    const u = this.use("rib", "knit");
    gl.uniform3fv(u.col, col);
    gl.uniform1f(u.side, side);
    gl.uniform1f(u.alpha, alpha);
    gl.bindVertexArray(this.vaoR);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.rn * 2);
  }
}

const spin = (r: number[], t: number, sp = 1) => ({
  rx: r[0] * 6.28 + t * (r[3] - 0.5) * 1.1 * sp,
  ry: r[1] * 6.28 + t * (r[4] - 0.5) * 1.3 * sp,
  rz: r[2] * 6.28 + t * (r[5] - 0.5) * 0.8 * sp,
});

const seeds = (seed: number, n: number) => {
  const f = rng(seed);
  const o: number[][] = [];
  for (let i = 0; i < n; i++) o.push(Array.from({ length: 12 }, f));
  return o;
};

const GUST = SLIDES.map((_, i) => [seeds(100 + i, 5), seeds(200 + i, 4)]);
const AMB = SLIDES.map((_, i) => seeds(300 + i, 5));
const DEG = Math.PI / 180;
const T = 1.7;
const HOLD = 1;
const INTRO = 2.7; // one switch, the pause before the next one, the intro (seconds)
const FLOWER = seeds(7, 46);
const LOOSE = seeds(9, 17);
const PUFF = SLIDES.map((_, i) => seeds(500 + i, 6));
const GATHER = seeds(77, 8);

// from: where each bouquet arrives from; at: its part of the scroll
const FIN: Array<{
  i: number;
  x: number;
  b: number;
  ih: number;
  from?: [number, number];
  at: [number, number];
  t?: [number, number];
}> = [
  { i: 4, x: 152, b: 793, ih: 408, from: [-1, 0], at: [0.25, 0.5], t: [-0.34, 0] },
  { i: 5, x: 1262, b: 795, ih: 404, from: [1, 0], at: [0.61, 0.86], t: [0.34, 0] },
  { i: 3, x: 553, b: 793, ih: 466, from: [0, -1], at: [0.37, 0.62], t: [0, -0.32] },
  { i: 1, x: 357, b: 793, ih: 392, from: [-1, 0], at: [0.13, 0.38], t: [-0.16, 0] },
  { i: 2, x: 1040, b: 795, ih: 404, from: [1, 0], at: [0.49, 0.74], t: [0.18, 0] },
  { i: 0, x: 792, b: 812, ih: 541, at: [-0.03, 0.24] },
];

const TALLPOS: Record<number, [number, number, number]> = {
  4: [0.17, 0.655, 250],
  3: [0.5, 0.62, 270],
  5: [0.82, 0.655, 250],
  1: [0.2, 0.89, 250],
  2: [0.81, 0.89, 250],
  0: [0.5, 0.91, 330],
};

const FREST: [number, number, number][] = [
  [0.6, 0.055, 0],
  [0.683, 0.19, 3],
  [0.925, 0.325, 5],
  [0.04, 0.395, 4],
  [0.322, 0.925, 1],
  [0.487, 0.275, 2],
  [0.83, 0.12, 0],
];

function buildDynamicSlides(items?: GalleryItem[]) {
  if (!items || items.length === 0) {
    return SLIDES.map((base, i) => {
      const photo = personal.photos[i] as { src: string; caption: string; description?: string } | undefined;
      const desc = photo?.description?.trim() || photo?.caption || base.line;
      const photos = [
        { src: SRC[base.id], description: desc, adjust: DEFAULT_BOUQUET_ADJUSTMENTS },
        ...(photo?.src
          ? [{ src: photo.src, description: desc, adjust: { ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" as const } }]
          : []),
      ];
      return {
        ...base,
        styleIndex: i,
        key: base.id,
        displayName: base.word,
        photoUrl: SRC[base.id],
        imageAdjust: DEFAULT_BOUQUET_ADJUSTMENTS,
        memoryUrl: photo?.src,
        memoryAdjust: { ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" as const },
        description: desc,
        photos,
      };
    });
  }
  return items.map((item, i) => {
    const styleIdx = (item.styleIndex ?? i) % SLIDES.length;
    const base = SLIDES[styleIdx];
    const primaryUrl = item.imageUrl || SRC[base.id];
    const primaryAdjust = item.imageAdjust ?? DEFAULT_BOUQUET_ADJUSTMENTS;
    const memAdjust = item.memoryAdjust ?? { ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" as const };
    const desc = item.description || base.line;
    const photos = [
      { src: primaryUrl, description: desc, adjust: primaryAdjust },
      ...(item.memoryUrl && item.memoryUrl !== primaryUrl
        ? [{ src: item.memoryUrl, description: desc, adjust: memAdjust }]
        : []),
    ];
    return {
      ...base,
      styleIndex: styleIdx,
      key: item.id || `${base.id}-${i}`,
      displayName: item.name,
      word: item.name,
      label: `CROCHET ${item.name.toUpperCase()}`,
      photoUrl: primaryUrl,
      imageAdjust: primaryAdjust,
      memoryUrl: item.memoryUrl,
      memoryAdjust: memAdjust,
      description: desc,
      photos,
    };
  });
}

export default function Gallery({
  onNext,
  content,
}: {
  onNext: () => void;
  content?: GalleryContent;
}) {
  const dynamicSlides = useMemo(() => buildDynamicSlides(content?.items), [content?.items]);
  const totalCount = dynamicSlides.length;
  const totalLabel = String(totalCount).padStart(2, "0");
  const galleryHeading = content?.heading?.trim() || "CLICK THE BOUQUET TO VIEW THE IMAGE";
  const allPhotosLabel = content?.allPhotosButtonText?.trim() || "See All Photos ✨";
  const playSongLabel = content?.playSongButtonText?.trim() || "Play your song";

  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasBootedRef = useRef(false);
  const loadedUrlsRef = useRef<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [imgLoading, setImgLoading] = useState(false);

  const safeActiveIdx = Math.min(activeCardIdx, Math.max(0, totalCount - 1));
  const activeSlide = dynamicSlides[safeActiveIdx];
  const nextSlide = totalCount > 1 ? dynamicSlides[(safeActiveIdx + 1) % totalCount] : null;
  const activePhotoUrl = activeSlide?.photoUrl ?? "";
  const nextPhotoUrl = nextSlide?.photoUrl ?? "";

  // Show a subtle loading indicator only if the active image takes >100ms and isn't already cached
  useEffect(() => {
    if (showAll || !activePhotoUrl || loadedUrlsRef.current.has(activePhotoUrl)) {
      setImgLoading(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (!loadedUrlsRef.current.has(activePhotoUrl)) {
        setImgLoading(true);
      }
    }, 100);
    return () => window.clearTimeout(timer);
  }, [activePhotoUrl, showAll]);

  useEffect(() => {
    if (lightbox === null) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [lightbox]);

  useEffect(() => {
    if (showAll) return;
    const root = rootRef.current;
    if (!root) return;

    // Load exact Newsreader & Instrument Sans fonts once into document.head
    if (!document.getElementById("loopwell-google-fonts")) {
      const link = document.createElement("link");
      link.id = "loopwell-google-fonts";
      link.rel = "stylesheet";
      link.href = GOOGLE_FONTS_HREF;
      document.head.appendChild(link);
    }

    const q1 = <E extends Element>(sel: string) => root.querySelector<E>(sel);
    const stageEl = q1<HTMLDivElement>(".stage");
    const canvasEl = q1<HTMLCanvasElement>(".stage canvas");
    const heroEl = q1<HTMLElement>(".hero");
    const heroUiEl = q1<HTMLDivElement>(".hero .ui");
    const copyEl = q1<HTMLDivElement>(".copy");
    const stageHintEl = q1<HTMLParagraphElement>("[data-el='stageHint']");
    const hitBtn = q1<HTMLButtonElement>("[data-el='hit']");
    const panelEl = q1<HTMLElement>("[data-el='panel']");
    const panelWordEl = q1<HTMLParagraphElement>("[data-el='panelWord']");
    const panelDescEl = q1<HTMLParagraphElement>("[data-el='panelDesc']");
    const panelNumEl = q1<HTMLElement>("[data-el='panelNum']");
    const panelAllEl = q1<HTMLButtonElement>("[data-el='panelAll']");
    const panelPrevBtn = q1<HTMLButtonElement>("[data-el='panelPrev']");
    const panelNextBtn = q1<HTMLButtonElement>("[data-el='panelNext']");
    const nextPhotoWrapEl = q1<HTMLDivElement>("[data-el='nextPhotoWrap']");
    const nextPhotoBtn = q1<HTMLButtonElement>("[data-el='nextPhotoBtn']");
    const closeBtn = q1<HTMLButtonElement>("[data-el='close']");
    const numEl = q1<HTMLElement>("[data-el='num']");
    const nwLines = Array.from(root.querySelectorAll<HTMLParagraphElement>("[data-el='nwLine']"));

    if (
      !stageEl ||
      !canvasEl ||
      !heroEl ||
      !heroUiEl ||
      !copyEl ||
      !stageHintEl ||
      !hitBtn ||
      !panelEl ||
      !panelWordEl ||
      !panelDescEl ||
      !panelNumEl ||
      !panelAllEl ||
      !panelPrevBtn ||
      !panelNextBtn ||
      !nextPhotoWrapEl ||
      !nextPhotoBtn ||
      !closeBtn ||
      !numEl
    ) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const skipIntro = reduced || hasBootedRef.current;
    const images: Record<string, HTMLImageElement> = {};
    const wordCanvas: Record<string, WordCanvas> = {};
    const L = { q: 1, w: 1, h: 1, tall: false, u: 1, copy: 0, pin: 2900, top: 1, d: 1 };
    const OPEN_DUR = 0.9;
    const state: {
      cur: number;
      tr: { from: number; to: number; dir: number; s: number } | null;
      queue: number;
      intro: number | null;
      hold: number;
      drag: boolean;
      opened: boolean;
      photoIdx: number;
      openAmt: number;
      openFrom: number;
      openTo: number;
      openT: number;
      openGust: number | null;
    } = {
      cur: 0,
      tr: null,
      queue: 0,
      intro: skipIntro ? null : 0,
      hold: 0,
      drag: false,
      opened: false,
      photoIdx: 0,
      openAmt: 0,
      openFrom: 0,
      openTo: 0,
      openT: 1,
      openGust: null,
    };

    let stage: Stage | null = null;
    let rafId = 0;
    let disposed = false;
    let ro: ResizeObserver | null = null;
    let seen = 0;
    let late = 0;
    let last = 0;
    let ready = false;
    let shown = -1;

    const getRootTop = () => root.getBoundingClientRect().top + window.scrollY;
    const getLocalScrollY = () => window.scrollY - getRootTop();

    function layout() {
      if (!root || !stageEl || !copyEl || !stage) return;
      const w = root.clientWidth || document.documentElement.clientWidth;
      const h = stageEl.clientHeight;
      L.w = w;
      L.h = h;
      L.tall = w / h < 0.9;
      L.u = L.tall ? Math.min(w / 390, h / 844) : Math.min(w / 1440, h / 900);
      root.style.setProperty("--u", L.u + "px");
      root.classList.toggle("tall", L.tall);
      root.classList.toggle("narrow", w < 620);
      L.copy = copyEl.offsetTop;
      const d = Math.min(window.devicePixelRatio || 1, 1.5) * L.q;
      stage.size(w, h, d);
      L.pin = 2900;
      L.top = h;
      L.d = d;
    }

    function geom(s: SlideItem): Geom {
      const { w, h, u, tall } = L;
      const o = state.openAmt;
      let ih: number;
      let cx: number;
      let cy: number;
      if (tall) {
        const top = 60 * u;
        const bot = L.copy - 6 * u;
        const closedIh = Math.min((bot - top) * 1.03, w * 1.16);
        const closedCy = (top + bot) / 2 + 4 * u;
        const openIh = Math.min(h * 0.34, w * 0.72);
        const openCy = 66 * u + openIh * 0.5;
        ih = mix(closedIh, openIh, o);
        cx = w * 0.5;
        cy = mix(closedCy, openCy, o);
      } else {
        const closedIh = 694 * u;
        const closedCx = w * 0.495;
        const closedCy = h - 74 * u - closedIh * 0.484;
        const openIh = Math.min(640 * u, h * 0.72);
        const openCx = Math.max(openIh * 0.44, w * 0.255);
        const openCy = h * 0.51;
        ih = mix(closedIh, openIh, o);
        cx = mix(closedCx, openCx, o);
        cy = mix(closedCy, openCy, o);
      }
      const iw = ih * 0.8;
      const x = cx;
      const k = ih / 694;
      return {
        x,
        y: cy,
        ih,
        iw,
        k,
        tx: x + (s.tie[0] - 0.5) * iw + (tall ? 0 : 22 * u),
        ty: cy + (s.tie[1] - 0.5) * ih,
        R: tall ? Math.min(w * 0.43, 392 * k) : 392 * k,
      };
    }

    function ambient(i: number, t: number): Petal[] {
      const s = SLIDES[i];
      const { w, h, u, tall } = L;
      const flip = i % 2;
      return REST.map((p, j) => {
        const r = AMB[i][j];
        let fx = p[0] + (r[6] - 0.5) * 0.03;
        let fy = p[1] + (r[7] - 0.5) * 0.05;
        if (flip && j !== 1 && j !== 4) fy = mix(fy, 0.98 - fy, 0.35);
        if (i && j === 1 && !tall) {
          fx = 0.262;
          fy = 0.375;
        }
        if (tall) {
          fx = 0.5 + (fx - 0.5) * 1.12;
          fy = 0.1 + fy * 0.52;
        }
        const a = t * 0.32 + r[8] * 6.28;
        return {
          x: fx * w + Math.sin(a) * 13 * u,
          y: fy * h + Math.cos(a * 0.8) * 10 * u,
          s: p[2] * 1.32 * (tall ? u * 0.78 : u),
          c: s.cells[j % 4],
          rx: Math.sin(a * 0.7 + r[0] * 6) * 0.55,
          ry: Math.cos(a * 0.6 + r[1] * 6) * 0.6,
          rz: r[2] * 6.28 + Math.sin(a * 0.5) * 0.35,
          bend: 0.7,
          blur: j === 4 ? 0.006 : 0,
        };
      });
    }

    function gust(i: number, k: number, s: number, dir: number, back: Petal[], front: Petal[]) {
      const { w, h, u } = L;
      const S = SLIDES[i];
      const z = L.tall ? u * 0.8 : u;
      for (const [j, r] of GUST[i][k].entries()) {
        const st = k ? 0.16 + j * 0.07 : j * 0.04;
        const dur = 0.75 + r[1] * 0.3;
        const t = (s - st) / dur;
        if (t <= 0 || t >= 1) continue;
        const e = mix(t, io(t), 0.5);
        const size = (46 + r[3] * 40) * z;
        let x = mix(w + size, -size - w * 0.05, e);
        if (dir < 0) x = w - x;
        const y = ((j * 0.618 + k * 0.31 + r[2] * 0.12) % 1) * h * 0.94 + h * 0.03 + Math.sin(t * 3 + r[4] * 6) * h * 0.05;
        (j % 2 ? front : back).push({
          x,
          y,
          s: size,
          c: S.cells[j % 4],
          ...spin([r[5], r[6], r[7], r[8], r[9], r[10]], s, 4),
          bend: 0.8,
        });
      }
    }

    function settle(i: number, t: number, s: number, dir: number, back: Petal[], front: Petal[]) {
      for (const [j, p] of ambient(i, t).entries()) {
        const e = outCubic(seg(s, 0.3 + j * 0.06, 1.25 + j * 0.06));
        if (e <= 0) continue;
        p.x += dir * (1 - e) * L.w * 1.1;
        p.rz = (p.rz || 0) + (1 - e) * 4;
        (j === 1 ? front : back).push(p);
      }
    }

    function ribbonPts(
      st: Stage,
      g: Geom,
      o: { from: number; to: number; m: number; ry: number; climb: number; wind: number; R: number; cx: number; cy: number },
      t: number
    ) {
      const n = st.rn;
      const pts: number[][] = [];
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1);
        const a = mix(o.from, o.to, q);
        const turn = Math.max(0, a - Math.PI * 0.6) / (Math.PI * 2);
        const b = o.m * a;
        const wob = Math.sin(b * 2 + t * 0.9) * 4 * g.k + Math.sin(b * 3 - t * 0.6) * 3 * g.k;
        const rad = o.R * (1 - 0.1 * Math.min(1, turn) * o.wind);
        pts.push([o.cx + o.m * Math.sin(a) * rad, o.cy + Math.cos(a) * o.ry - o.climb * Math.min(1.25, turn) + wob, Math.cos(a), a]);
      }
      st.ribbonBuild(pts, 23 * g.k * io(clamp((o.to - o.from) / 0.9)));
    }

    function drawBouquet(
      st: Stage,
      i: number,
      g: Geom,
      t: number,
      o: { sway?: number; dx?: number; dy?: number; sc?: number; alpha?: number; blur?: number; spread?: number } = {}
    ) {
      const sway = Math.sin(t * 0.7 + i) * 0.009 * (o.sway ?? 1);
      const px = g.ih * 0.42; // turns around the bow
      st.sprite(
        SLIDES[i].id,
        g.x + (o.dx || 0) + Math.sin(sway) * px * 0.35,
        g.y + (o.dy || 0),
        g.iw * (o.sc || 1),
        g.ih * (o.sc || 1),
        { rot: sway, alpha: o.alpha ?? 1, blur: o.blur || 0, spread: o.spread || 0 }
      );
    }

    function word(st: Stage, i: number, g: Geom, alpha: number, dx: number) {
      const c = wordCanvas[SLIDES[i].id];
      if (!c) return;
      const { w, h, u, tall } = L;
      const o = state.openAmt;
      const baseWw = tall ? w * 0.94 : Math.min(c.wide, 900) * u;
      const ww = tall ? mix(baseWw, w * 0.72, o) : mix(baseWw, Math.min(baseWw * 0.62, w * 0.42), o);
      const wh = (ww * c.height) / c.width;
      const cx = tall ? w * 0.5 : mix(w * 0.492, g.x, o);
      const cy = tall ? g.y - g.ih * 0.37 : mix(h * 0.215, g.y - g.ih * 0.38, o);
      st.sprite("w_" + SLIDES[i].id, cx + dx, cy, (ww * c.width) / c.inner, (wh * c.width) / c.inner, {
        alpha: alpha * mix(1, 0.55, o),
        raw: true,
        tint: hex(SLIDES[i].dark ? CREAM : INK),
      });
    }

    function wrapRibbon(st: Stage, g: Geom, s: number, t: number, dir: number) {
      const E = 82 * DEG;
      const wrap = io(seg(s, 0.56, 1.2));
      const to = E + wrap * 500 * DEG;
      const from = mix(mix(E, -E, outCubic(seg(s, 0.34, 0.62))), to, io(seg(s, 0.98, T)));
      ribbonPts(
        st,
        g,
        {
          from,
          to,
          m: dir,
          ry: mix(-34, 78, io(seg(s, 0.56, 0.95))) * g.k,
          climb: g.ih * 0.47 * wrap,
          wind: wrap,
          R: g.R * mix(1.08, 1, wrap),
          cx: mix(L.w * 0.5, g.tx, wrap),
          cy: g.ty - 18 * g.k - mix(30, 0, wrap) * g.k,
        },
        t
      );
    }

    function renderIntro(st: Stage, q: number) {
      const { w, h } = L;
      const fade = 1 - io(seg(q, 1.5, 2.25));
      if (fade <= 0) return;
      const gl = st.gl;
      if (!gl) return;
      if (!st.fbo) st.makeFbo();
      gl.bindFramebuffer(gl.FRAMEBUFFER, st.fbo);
      gl.viewport(0, 0, st.fw, st.fh);
      const p = hex(PAPER);
      st.bg(p, p, [0, 0, 0, 0], 0, 0, 0.3);
      const base = Math.min(w, h * 1.3);
      const cx = w * 0.5;
      const cy = h * 0.46;
      const D = Math.hypot(w, h);
      const grow = inQuad(seg(q, 0.35, 1.5)) * 0.55 + io(seg(q, 0.35, 1.5)) * 0.45;
      const R = mix(base * 0.115, D * 0.74, grow);
      const turn = q * 0.22;
      const open = mix(0.62, 1, io(seg(q, 0.3, 1.3)));
      const list: Petal[] = [];
      const n = FLOWER.length;
      for (let i = n - 1; i >= 0; i--) {
        const f = i / (n - 1);
        const r = FLOWER[i];
        const show = io(clamp((open - f * 0.92) * 9 + 0.35));
        if (show <= 0) continue;
        const ang = i * 2.39996 + turn * (1 - f * 0.5) + (r[0] - 0.5) * 0.2;
        const len = R * mix(0.36, 1.18, Math.pow(f, 0.8)) * show;
        const lift = mix(1.05, 0.12, Math.pow(f, 0.6));
        list.push({
          x: cx + Math.cos(ang) * R * f * 0.1,
          y: cy + Math.sin(ang) * R * f * 0.1,
          s: len,
          c: f < 0.25 ? [0, 1][i % 2] : f < 0.6 ? [1, 2][i % 2] : [2, 3, 1][i % 3],
          rx: -lift,
          ry: (r[1] - 0.5) * 0.3,
          rz: ang + Math.PI / 2,
          bend: 0.55 + r[2] * 0.3,
          pv: -0.47,
          ao: 1,
          tone: mix(0.9, 1.06, f),
        });
      }
      for (let i = 0; i < 7; i++) {
        const an = i * 2.39996 + turn * 1.2;
        list.push({
          x: cx + Math.cos(an) * R * 0.075,
          y: cy + Math.sin(an) * R * 0.075,
          s: R * mix(0.44, 0.24, i / 6),
          c: i % 2,
          rx: -0.25,
          ry: 0.2,
          rz: an + Math.PI / 2,
          bend: 0.8,
          ao: 1,
          tone: mix(0.8, 1, i / 6),
        });
      }
      const fly = mix(io(seg(q, 0, 0.9)), inQuad(seg(q, 0, 0.9)), 0.5);
      const loose: Petal[] = LOOSE.map((r, i) => {
        const a = (i / LOOSE.length) * 6.283 + r[0] * 0.3 + q * 0.35;
        const d = mix(base * 0.215, D * 0.72, fly) * (1 + (r[1] - 0.5) * 0.22);
        return {
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          s: base * (0.07 + r[2] * 0.05) * mix(1, 2.1, fly),
          c: i % 4,
          ...spin(r.slice(3, 9), q, 2.4),
          bend: 0.8,
          blur: fly > 0.3 ? 0.004 + r[9] * 0.008 : 0,
        };
      });
      st.petals(loose);
      st.petals(list, "big");
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      st.begin();
      st.sprite("fbo", w / 2, h / 2, w, h, { alpha: fade, raw: true, uv: [0, 1, 1, -1] });
    }

    function tplIdx(idx: number): number {
      const item = dynamicSlides[idx];
      if (!item) return Math.abs(idx) % SLIDES.length;
      return Math.abs(item.styleIndex) % SLIDES.length;
    }

    function renderHero(t: number) {
      if (!stage) return;
      const st = stage;
      const { w, h, u } = L;
      st.begin();
      if (state.intro !== null && state.intro < 1.5) {
        renderIntro(st, state.intro);
        return;
      }
      const tr = state.tr;
      const i = tr ? tplIdx(tr.to) : tplIdx(state.cur);
      const fromIdx = tr ? tplIdx(tr.from) : i;
      const S = SLIDES[i];
      const g = geom(S);
      const bg = hex(S.bg);
      const back: Petal[] = [];
      const front: Petal[] = [];
      const s = tr ? tr.s : 99;
      const dir = tr ? tr.dir : 1;
      const intro = state.intro;
      // stage colour: tints, then opens as a circle, then warms to its final tone
      const cool = S.dark ? mix3(bg, [0.2, 0.16, 0.42], 0.22) : mix3(bg, [0.7, 0.77, 0.96], 0.42);
      const now = mix3(cool, bg, io(seg(s, 0.85, 1.6)));
      let a: number[] = now;
      let wipe = [0, 0, 0, 0];
      let rays = 0;
      if (tr && s < 0.72) {
        const A = SLIDES[fromIdx];
        const q = io(seg(s, 0.2, 0.7)) * Math.hypot(w, h * 0.55) * 1.03;
        a = mix3(
          hex(A.bg),
          cool.map((v, k) => mix(v, [0.8, 0.62, 0.8][k], 0.45)),
          io(seg(s, 0.06, 0.4))
        );
        wipe = [dir > 0 ? w * 1.02 : -w * 0.02, h * 0.48, q, q > 0 ? 26 * u + q * 0.05 : 0];
      }
      if (tr && S.rays) rays = io(seg(s, 0.3, 0.7)) * (1 - io(seg(s, 1.0, 1.65)));
      const vig = (item: SlideItem) => (item.dark ? 1 : 0.32);
      const shade = (item: SlideItem) => (item.dark ? [0.14, 0.03, 0.08] : mix3(hex(item.bg), [0.25, 0.12, 0.16], 0.75));
      const deep = (item: SlideItem) => (item.dark ? 0.42 : 0.3);
      st.bg(a, now, wipe, rays, t * 0.12, tr ? mix(vig(SLIDES[fromIdx]), vig(S), io(seg(s, 0.06, 0.6))) : vig(S));
      const floor = (q: Geom) => (L.tall ? q.y + q.ih * 0.49 : h - 70 * u);
      const old = tr && s < 0.56 ? SLIDES[fromIdx] : null;
      const go = old ? geom(old) : null;
      const od = old ? -dir * w * 0.2 * inQuad(seg(s, 0, 0.55)) : 0;
      const oa = old ? 1 - io(seg(s, 0.16, 0.54)) : 0;
      const ia = tr ? io(seg(s, 0.44, 0.74)) : intro !== null ? io(seg(intro, 1.7, 2.0)) : 1;
      const id = tr ? dir * w * 0.2 * (1 - outQuint(seg(s, 0.42, 1.45))) : 0;
      if (old && go) st.shadow(go.x + od, floor(go), go.ih * 0.42, go.ih * 0.05, shade(old), deep(old) * oa);
      st.shadow(g.x + id, floor(g), g.ih * 0.42, g.ih * 0.05, shade(S), deep(S) * (tr ? ia : 1));
      if (old && go && tr) word(st, fromIdx, go, (old.dark ? 0.2 : 0.1) * (1 - io(seg(s, 0, 0.32))), od * 0.5);
      word(st, i, g, (S.dark ? 0.2 : 0.1) * (tr ? io(seg(s, 0.5, 1.0)) : 1), tr ? dir * w * 0.06 * (1 - outCubic(seg(s, 0.5, 1.3))) : 0);
      if (tr) {
        gust(fromIdx, 0, s, dir, back, front);
        gust(i, 1, s, dir, back, front);
        for (const [j, p] of ambient(fromIdx, t).entries()) {
          const e = inQuad(seg(s, j * 0.025, 0.5 + j * 0.025));
          if (e >= 1) continue;
          p.x -= dir * e * w * 1.15;
          (j === 1 ? front : back).push(p);
        }
      } else if (state.openGust !== null && state.openGust < T) {
        gust(i, 1, state.openGust, 1, back, front);
      }
      settle(i, t, s, dir, back, front);
      st.petals(back);
      const ribFromTr = Boolean(tr && s > 0.34 && s < T);
      const ribFromOpen = Boolean(!tr && state.openGust !== null && state.openGust > 0.02 && state.openGust < 1.36);
      const rib = ribFromTr || ribFromOpen;
      const col = ribFromTr && tr
        ? mix3(hex(SLIDES[fromIdx].yarn), hex(S.yarn), 0.25 + 0.75 * io(seg(s, 0.6, 0.95)))
        : ribFromOpen
        ? hex(S.yarn)
        : null;
      const ribAlpha = ribFromTr ? 1 : ribFromOpen && state.openGust !== null ? 1 - io(seg(state.openGust, 1.0, 1.36)) : 0;
      if (rib && col) {
        wrapRibbon(st, g, ribFromTr ? s : (state.openGust ?? 0) + 0.34, t, dir);
        st.ribbon(-1, col, ribAlpha);
      }
      if (oa > 0 && go && tr) drawBouquet(st, tr.from, go, t, { dx: od, alpha: oa, blur: 0.012 * seg(s, 0.16, 0.54) });
      const f = intro !== null ? seg(intro, 1.75, 2.3) : 1;
      if (ia > 0) {
        drawBouquet(st, i, g, t, {
          dx: id,
          alpha: ia,
          blur: tr ? 0.018 * (1 - io(seg(s, 0.44, 0.86))) : 0.012 * (1 - f),
          spread: 0.05 * (1 - outCubic(f)),
        });
      }
      if (rib && col) st.ribbon(1, col, ribAlpha);
      st.petals(front);
      if (intro !== null) renderIntro(st, intro);
    }

    function text(i: number, force = false) {
      if (
        (!force && shown === i) ||
        !numEl ||
        !panelWordEl ||
        !panelDescEl ||
        !panelNumEl ||
        !panelAllEl ||
        !nextPhotoWrapEl ||
        !hitBtn
      ) {
        return;
      }
      shown = i;
      setActiveCardIdx(i);
      const s = dynamicSlides[i];
      const n = String(i + 1).padStart(2, "0");
      const activePhotoIdx = Math.min(state.photoIdx, Math.max(0, s.photos.length - 1));
      const activePhoto = s.photos[activePhotoIdx] ?? s.photos[0];
      numEl.textContent = n;
      panelWordEl.textContent = s.displayName;
      panelDescEl.textContent = activePhoto?.description || s.description;
      panelNumEl.textContent = n;
      const isLast = i === totalCount - 1;
      nextPhotoWrapEl.style.display = "flex";
      nextPhotoBtn!.textContent = isLast ? allPhotosLabel : "NEXT →";
      panelNextBtn!.style.display = "none";
      panelAllEl.style.display = "none";
      hitBtn.setAttribute("aria-label", state.opened ? `Close ${s.displayName} bouquet` : `Open ${s.displayName} bouquet`);
    }

    function renderText() {
      if (!heroUiEl || !copyEl || !stageHintEl || !panelEl || !hitBtn) return;
      const tr = state.tr;
      const q = state.intro;
      const o = state.openAmt;
      const curIdx = tr ? (tr.s < 0.5 ? tr.from : tr.to) : state.cur;
      const curItem = SLIDES[tplIdx(curIdx)];
      const curSlideTpl = SLIDES[tplIdx(state.cur)];
      let ink = curSlideTpl.dark ? CREAM : INK;
      let darkAmt = curSlideTpl.dark ? 1 : 0;
      let full = 1;
      let panelTrAlpha = 1;
      let panelTrShift = 0;
      let introReveal = 1;
      let activeReveal = 1;
      let activeShift = 0;
      let activeIndex = state.cur;
      if (tr) {
        const s = tr.s;
        const out = s < 0.5;
        text(out ? tr.from : tr.to);
        const fromTpl = SLIDES[tplIdx(tr.from)];
        const toTpl = SLIDES[tplIdx(tr.to)];
        const A = hex(fromTpl.dark ? CREAM : INK);
        const B = hex(toTpl.dark ? CREAM : INK);
        const k = io(seg(s, 0.22, 0.5));
        ink = css(mix3(A, B, k));
        darkAmt = mix(fromTpl.dark ? 1 : 0, toTpl.dark ? 1 : 0, k);
        activeIndex = out ? tr.from : tr.to;
        if (out) {
          const pOut = inQuad(seg(s, 0, 0.28));
          activeReveal = 1 - pOut;
          activeShift = -pOut * 22;
        } else {
          const pIn = outQuint(seg(s, 0.58, 1.32));
          activeReveal = pIn;
          activeShift = (1 - pIn) * 24;
        }
        panelTrAlpha = out ? 1 - io(seg(s, 0, 0.24)) : io(seg(s, 0.62, 1.24));
        panelTrShift = out ? -tr.dir * 26 * inQuad(seg(s, 0, 0.26)) : tr.dir * 34 * (1 - outQuint(seg(s, 0.6, 1.3)));
      } else {
        text(state.cur);
        if (q !== null) {
          full = io(seg(q, 1.4, 1.75));
          introReveal = outQuint(seg(q, 1.55, 2.25));
          activeShift = (1 - introReveal) * 24;
        }
      }
      heroUiEl.style.opacity = String(full);
      heroUiEl.style.color = ink;

      // Show exactly one complete New Year message per flower, completely replacing the previous one
      const activeLineIdx = Math.min(activeIndex, nwLines.length - 1);
      nwLines.forEach((el, k) => {
        if (k === activeLineIdx) {
          const p = tr ? activeReveal : introReveal;
          el.style.display = "block";
          el.style.opacity = String(p);
          el.style.transform = `translateY(${activeShift.toFixed(2)}px)`;
        } else {
          el.style.display = "none";
          el.style.opacity = "0";
        }
      });

      // Fade left-side wish cleanly while a bouquet is open so the opened view is uncluttered
      const copyFade = 1 - io(seg(o, 0, 0.55));
      copyEl.style.opacity = String(copyFade);
      stageHintEl.style.opacity = String(q === null ? copyFade * 0.96 : 0);

      // Update panel theme tokens smoothly so dark/light transitions stay cohesive
      const panelAlpha = io(seg(o, 0.28, 0.98)) * panelTrAlpha * (q === null ? 1 : 0);
      const panelRise = (1 - outQuint(seg(o, 0.22, 1))) * 26;
      const cardBg =
        darkAmt > 0.5
          ? `rgba(255, 243, 230, ${(0.14 * (0.65 + 0.35 * darkAmt)).toFixed(3)})`
          : `rgba(255, 248, 238, ${(0.72 * (1 - darkAmt * 0.2)).toFixed(3)})`;
      const cardBorder = darkAmt > 0.5 ? "rgba(255, 243, 230, 0.3)" : "rgba(74, 47, 58, 0.16)";
      const cardShadow = darkAmt > 0.5 ? "rgba(28, 8, 16, 0.48)" : "rgba(74, 47, 58, 0.18)";
      panelEl.style.setProperty("--lw-ink", ink);
      panelEl.style.setProperty("--lw-card-bg", cardBg);
      panelEl.style.setProperty("--lw-card-border", cardBorder);
      panelEl.style.setProperty("--lw-card-shadow", cardShadow);
      panelEl.style.opacity = String(panelAlpha);
      panelEl.style.visibility = panelAlpha > 0.01 ? "visible" : "hidden";
      panelEl.style.pointerEvents = state.opened && panelAlpha > 0.55 ? "auto" : "none";
      panelEl.style.transform = L.tall
        ? `translate(${panelTrShift.toFixed(1)}px, ${panelRise.toFixed(1)}px)`
        : `translate(${panelTrShift.toFixed(1)}px, calc(-50% + ${panelRise.toFixed(1)}px))`;

      // Keep clickable bouquet hit-area aligned over the active bouquet
      const hg = geom(curItem);
      hitBtn.style.left = `${(hg.x - hg.iw * 0.44).toFixed(1)}px`;
      hitBtn.style.top = `${(hg.y - hg.ih * 0.48).toFixed(1)}px`;
      hitBtn.style.width = `${(hg.iw * 0.88).toFixed(1)}px`;
      hitBtn.style.height = `${(hg.ih * 0.96).toFixed(1)}px`;
      hitBtn.style.pointerEvents = q === null ? "auto" : "none";
      hitBtn.setAttribute("aria-label", state.opened ? `Close ${curItem.word} bouquet` : `Open ${curItem.word} bouquet`);
    }

    function setOpened(open: boolean, keepPhotoIdx = false) {
      if (state.intro !== null || state.opened === open) return;
      state.opened = open;
      if (!open && !keepPhotoIdx) {
        state.photoIdx = 0;
      }
      if (open) {
        text(state.cur, true);
      }
      state.openFrom = state.openAmt;
      state.openTo = open ? 1 : 0;
      state.openT = reduced ? 1 : 0;
      state.hold = 0;
      if (reduced) {
        state.openAmt = state.openTo;
        state.openGust = null;
      } else {
        state.openGust = open ? 0 : null;
      }
    }

    function goToNextBouquetOrAll() {
      const isLast = state.cur === totalCount - 1;
      if (isLast) {
        setShowAll(true);
        return;
      }
      setOpened(false);
      go(1);
    }

    function goToPrevBouquet() {
      setOpened(false);
      go(-1);
    }

    function toggleBouquet() {
      setOpened(!state.opened, state.opened ? false : true);
    }

    function go(d: number) {
      if (state.intro !== null || totalCount <= 1) return;
      if (state.tr) {
        state.queue = d;
        return;
      }
      state.photoIdx = 0;
      const to = (state.cur + d + totalCount) % totalCount;
      if (reduced) {
        state.cur = to;
        text(to, true);
        return;
      }
      state.openGust = null;
      state.tr = { from: state.cur, to, dir: d, s: 0 };
    }

    function frame(ms: number) {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);
      if (!ready || !stage || !heroEl) return;
      const t = ms / 1000;
      const raw = t - last;
      const dt = Math.min(0.05, raw);
      last = t;
      if (dt <= 0) return;
      // if more than a fifth of the last 90 frames ran late, draw slightly smaller (never below 72%)
      if (raw < 0.2) {
        late += raw > 0.022 ? 1 : 0;
        if (++seen >= 90) {
          if (late > 18 && L.q > 0.75 && !state.tr && state.intro === null) {
            L.q *= 0.85;
            layout();
          }
          seen = late = 0;
        }
      }
      if (state.intro !== null) {
        state.intro += dt;
        if (state.intro >= INTRO) {
          state.intro = null;
          stage.dropFbo();
        }
      }
      if (state.tr) {
        state.tr.s += dt;
        if (state.tr.s >= T) {
          state.cur = state.tr.to;
          state.tr = null;
          state.hold = 0;
          if (state.queue) {
            const d = state.queue;
            state.queue = 0;
            go(d);
          }
        }
      }
      if (state.openT < 1) {
        state.openT = Math.min(1, state.openT + dt / OPEN_DUR);
        state.openAmt = mix(state.openFrom, state.openTo, state.openTo > state.openFrom ? outQuint(state.openT) : io(state.openT));
      }
      if (state.openGust !== null) {
        state.openGust += dt;
        if (state.openGust >= T) state.openGust = null;
      }
      const y = getLocalScrollY();
      // slides move on by themselves while the hero is in view and no bouquet is open
      if (!reduced && !state.tr && !state.opened && state.intro === null && !state.drag && y >= -L.h * 0.3 && y < L.h * 0.3) {
        state.hold += dt;
        if (state.hold >= HOLD) go(1);
      }
      const loop = reduced ? 0 : t;
      stage.oy = 0;
      renderHero(loop);
      renderText();
    }

    function words() {
      for (const s of SLIDES) {
        const c = document.createElement("canvas") as WordCanvas;
        const x = c.getContext("2d") as (CanvasRenderingContext2D & { letterSpacing?: string }) | null;
        if (!x) continue;
        const f = "italic 300 420px Newsreader";
        x.font = f;
        if ("letterSpacing" in x) x.letterSpacing = "-8px";
        const m = x.measureText(s.word);
        const wd = m.width;
        c.width = Math.ceil(wd + 160);
        c.height = 600;
        const y = c.getContext("2d") as (CanvasRenderingContext2D & { letterSpacing?: string }) | null;
        if (!y) continue;
        y.font = f;
        if ("letterSpacing" in y) y.letterSpacing = "-8px";
        y.fillStyle = "#fff";
        y.fillText(s.word, 70, 420);
        c.inner = wd;
        c.wide = wd * 0.92;
        wordCanvas[s.id] = c;
      }
    }

    let sx: number | null = null;
    let x0 = 0;
    let y0 = 0;
    const onNextClick = () => goToNextBouquetOrAll();
    const onPrevClick = () => goToPrevBouquet();
    const onNextPhotoClick = () => goToNextBouquetOrAll();
    const onHitClick = () => toggleBouquet();
    const onCloseClick = () => setOpened(false);
    const onKeyDown = (e: KeyboardEvent) => {
      const y = getLocalScrollY();
      if (y < -L.h * 0.5 || y > L.h * 0.5) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape" && state.opened) setOpened(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest("a,button")) return;
      sx = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      state.drag = true;
    };
    const onPointerUp = (e: PointerEvent) => {
      state.drag = false;
      if (e.pointerId !== sx) return;
      sx = null;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.2) go(dx < 0 ? 1 : -1);
    };
    const onPointerCancel = () => {
      sx = null;
      state.drag = false;
    };

    const gatherLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-gather]"));
    const onGatherClick = (e: MouseEvent) => {
      e.preventDefault();
      setShowAll(true);
    };

    function wire() {
      panelNextBtn!.addEventListener("click", onNextClick);
      panelPrevBtn!.addEventListener("click", onPrevClick);
      nextPhotoBtn!.addEventListener("click", onNextPhotoClick);
      hitBtn!.addEventListener("click", onHitClick);
      closeBtn!.addEventListener("click", onCloseClick);
      window.addEventListener("keydown", onKeyDown);
      heroEl!.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
      gatherLinks.forEach((a) => a.addEventListener("click", onGatherClick));
    }

    async function boot() {
      text(0);
      stage = new Stage(canvasEl!);
      layout();
      if (!stage.gl) return;
      ro = new ResizeObserver(() => {
        if (!root || !stageEl) return;
        if (stageEl.clientHeight !== L.h || (root.clientWidth || document.documentElement.clientWidth) !== L.w) {
          layout();
        }
      });
      ro.observe(stageEl!);

      const fontLoads = Promise.race([
        Promise.allSettled([
          document.fonts.load("300 40px Newsreader"),
          document.fonts.load("italic 300 40px Newsreader"),
          document.fonts.load('500 16px "Instrument Sans"'),
        ]),
        new Promise((r) => setTimeout(r, 3000)),
      ]);

      await Promise.all([
        ...Object.entries(SRC).map(async ([k, f]) => {
          const i = new Image();
          i.crossOrigin = "anonymous";
          i.src = f;
          await i.decode();
          images[k] = i;
        }),
        fontLoads,
      ]);

      if (disposed) return;
      words();
      stage.load(images, wordCanvas);
      wire();
      // draw every picture once so nothing loads mid-move
      for (let i = 0; i < 6; i++) {
        state.cur = i;
        const k = state.intro;
        state.intro = null;
        renderHero(0);
        state.intro = k;
      }
      state.cur = 0;
      await new Promise((r) => setTimeout(r, 60));
      if (disposed) return;
      hasBootedRef.current = true;
      last = performance.now() / 1000;
      ready = true;
      rafId = requestAnimationFrame(frame);
    }

    boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      panelNextBtn.removeEventListener("click", onNextClick);
      panelPrevBtn.removeEventListener("click", onPrevClick);
      nextPhotoBtn.removeEventListener("click", onNextPhotoClick);
      hitBtn.removeEventListener("click", onHitClick);
      closeBtn.removeEventListener("click", onCloseClick);
      window.removeEventListener("keydown", onKeyDown);
      heroEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      gatherLinks.forEach((a) => a.removeEventListener("click", onGatherClick));
    };
  }, [showAll, dynamicSlides, totalCount]);

  const activeLightbox = lightbox === null ? null : dynamicSlides[lightbox];

  return (
    <div ref={rootRef} className={`loopwell-root ${showAll ? "is-grid" : "is-stage"}`}>
      <style dangerouslySetInnerHTML={{ __html: LOOPWELL_CSS }} />
      {!showAll ? (
        <div className="loopwell-main">
          <div className="stage">
            <canvas aria-hidden="true" />
            <section className="hero" id="bouquets" aria-roledescription="carousel" aria-label="Crochet bouquets">
              <div className="ui">
                <p className="stage-hint" data-el="stageHint">
                  {galleryHeading}
                </p>
                <button type="button" className="lw-hit" data-el="hit" aria-label="Open bouquet" />
                <div className="copy" aria-live="polite">
                  {NEW_YEAR_LINES.map((textLine, idx) => (
                    <p key={idx} className="nw-line" data-el="nwLine">
                      {textLine}
                    </p>
                  ))}
                </div>
                <aside className="lw-panel" data-el="panel" aria-label="Opened bouquet memory">
                  <div className="lw-panel-card">
                    <button type="button" className="lw-close" data-el="close" aria-label="Close bouquet">
                      <svg viewBox="0 0 14 14">
                        <path d="M2 2l10 10M12 2L2 12" />
                      </svg>
                    </button>
                    <div className="lw-panel-body">
                      <div className="lw-photo-mat">
                        {activeSlide && (
                          <NextImage
                            key={activeSlide.key}
                            src={activeSlide.photoUrl}
                            alt={activeSlide.displayName}
                            fill
                            priority
                            sizes="(max-width: 768px) 92vw, 540px"
                            unoptimized={shouldBypassImageOptimizer(activeSlide.photoUrl)}
                            style={getImageStyle(activeSlide.imageAdjust, DEFAULT_BOUQUET_ADJUSTMENTS)}
                            onLoad={() => {
                              loadedUrlsRef.current.add(activeSlide.photoUrl);
                              setImgLoading(false);
                            }}
                            onError={() => setImgLoading(false)}
                          />
                        )}
                        {imgLoading && (
                          <div className="lw-photo-loader" aria-live="polite" aria-label="Loading photograph">
                            <Loader2 size={24} className="animate-spin opacity-70" />
                          </div>
                        )}
                        {/* Background preload for ONLY the next bouquet's optimized image */}
                        {nextSlide && nextPhotoUrl && nextPhotoUrl !== activePhotoUrl && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
                          >
                            <NextImage
                              key={`preload-${nextSlide.key}`}
                              src={nextPhotoUrl}
                              alt=""
                              fill
                              loading="eager"
                              sizes="(max-width: 768px) 92vw, 540px"
                              unoptimized={shouldBypassImageOptimizer(nextPhotoUrl)}
                              onLoad={() => loadedUrlsRef.current.add(nextPhotoUrl)}
                            />
                          </div>
                        )}
                      </div>
                      <div className="lw-detail">
                        <div className="lw-desc">
                          <p className="lw-desc-word" data-el="panelWord" />
                          <p className="lw-desc-text" data-el="panelDesc" />
                        </div>
                        <div className="lw-panel-nav">
                          <button type="button" className="lw-nav-btn" data-dir="-1" data-el="panelPrev">
                            <svg viewBox="0 0 29 12">
                              <path d="M28 6H1M6 1.500 1 6l5 4.500" />
                            </svg>
                            Prev
                          </button>
                          <p className="lw-panel-count">
                            <i data-el="panelNum">01</i> / {totalLabel}
                          </p>
                          <button type="button" className="lw-nav-btn" data-dir="1" data-el="panelNext">
                            Next
                            <svg viewBox="0 0 29 12">
                              <path d="M1 6h27M23 1.500 28 6l-5 4.500" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="lw-all-btn"
                            data-el="panelAll"
                            onClick={() => setShowAll(true)}
                            style={{ display: "none" }}
                          >
                            {allPhotosLabel}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="lw-next-photo-wrap" data-el="nextPhotoWrap">
                    <button type="button" className="lw-next-photo-btn" data-el="nextPhotoBtn">
                      NEXT →
                    </button>
                  </div>
                </aside>
                <div className="foot">
                  <p className="count">
                    <i data-el="num">01</i> / &nbsp;{totalLabel}
                  </p>
                  <div className="foot-right" />
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="loopwell-grid-wrap" id="all-photos" aria-label="All bouquet photographs">
          <div className="loopwell-grid-bar">
            <button type="button" className="loopwell-grid-btn" onClick={() => { setLightbox(null); setShowAll(false); }}>
              ← Back to gallery
            </button>
            <p className="loopwell-grid-hint">Click to view the photos ✨</p>
            <span aria-hidden="true" />
          </div>
          <div className="loopwell-grid">
            {dynamicSlides.map((s, idx) => (
              <button
                key={s.key}
                type="button"
                className="loopwell-grid-card"
                onClick={() => setLightbox(idx)}
                aria-label={`View ${s.displayName}`}
              >
                <div className="loopwell-grid-img-wrap">
                  <NextImage
                    src={s.photoUrl}
                    alt={s.displayName}
                    fill
                    loading="lazy"
                    sizes="(max-width: 560px) 100vw, (max-width: 960px) 50vw, 33vw"
                    unoptimized={shouldBypassImageOptimizer(s.photoUrl)}
                    style={getImageStyle(s.imageAdjust, DEFAULT_BOUQUET_ADJUSTMENTS)}
                  />
                </div>
                <div className="loopwell-grid-meta">
                  <span className="loopwell-grid-name">{s.displayName}</span>
                  <span className="loopwell-grid-desc">{s.description}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="loopwell-grid-foot">
            <button type="button" className="loopwell-grid-btn primary" onClick={onNext}>
              <Music size={14} strokeWidth={1.8} />
              {playSongLabel}
            </button>
          </div>
        </div>
      )}

      {activeLightbox && lightbox !== null && (
        <div
          className="loopwell-lb"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.displayName}
          onClick={() => setLightbox(null)}
        >
          <div className="loopwell-lb-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="loopwell-lb-close" onClick={() => setLightbox(null)} aria-label="Close enlarged photo">
              <svg viewBox="0 0 14 14">
                <path d="M2 2l10 10M12 2L2 12" />
              </svg>
            </button>
            <div className="loopwell-lb-img-wrap">
              <NextImage
                src={activeLightbox.photoUrl}
                alt={activeLightbox.displayName}
                fill
                sizes="(max-width: 768px) 100vw, 580px"
                unoptimized={shouldBypassImageOptimizer(activeLightbox.photoUrl)}
                style={getImageStyle(activeLightbox.imageAdjust, DEFAULT_BOUQUET_ADJUSTMENTS)}
              />
            </div>
            <div className="loopwell-lb-info">
              <p className="loopwell-lb-word">{activeLightbox.displayName}</p>
              <p className="loopwell-lb-desc">{activeLightbox.description}</p>
              {activeLightbox.memoryUrl && (
                <div className="relative h-[120px] w-[160px] overflow-hidden rounded-[10px] border border-[#4a2f3a]/15 bg-white p-1">
                  <NextImage
                    className="loopwell-lb-thumb"
                    src={activeLightbox.memoryUrl}
                    alt={activeLightbox.displayName}
                    fill
                    loading="lazy"
                    sizes="160px"
                    unoptimized={shouldBypassImageOptimizer(activeLightbox.memoryUrl)}
                    style={getImageStyle(activeLightbox.memoryAdjust, { ...DEFAULT_IMAGE_ADJUSTMENTS, fit: "contain" })}
                  />
                </div>
              )}
              <button type="button" className="loopwell-grid-btn" onClick={() => setLightbox(null)}>
                ← Back to photos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
