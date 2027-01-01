"use client";
import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Move,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  DEFAULT_IMAGE_ADJUSTMENTS,
  getImageStyle,
  sanitizeImageAdjustments,
  type ImageAdjustments,
  type ImageFit,
} from "@/lib/content-types";

type ImageAdjustEditorProps = {
  src: string;
  alt: string;
  value?: Partial<ImageAdjustments>;
  defaults?: ImageAdjustments;
  aspectClass?: string;
  label?: string;
  onChange: (next: ImageAdjustments) => void;
};

const FIT_OPTIONS: { value: ImageFit; label: string }[] = [
  { value: "cover", label: "Cover" },
  { value: "contain", label: "Contain" },
  { value: "fill", label: "Fill" },
];

export default function ImageAdjustEditor({
  src,
  alt,
  value,
  defaults = DEFAULT_IMAGE_ADJUSTMENTS,
  aspectClass = "aspect-[4/3]",
  label = "Adjust Size, Zoom & Position",
  onChange,
}: ImageAdjustEditorProps) {
  const [open, setOpen] = useState(false);
  const adj = sanitizeImageAdjustments(value, defaults);

  const patch = (partial: Partial<ImageAdjustments>) => {
    onChange(sanitizeImageAdjustments({ ...adj, ...partial }, defaults));
  };

  const nudge = (dx: number, dy: number) => {
    patch({
      offsetX: adj.offsetX + dx,
      offsetY: adj.offsetY + dy,
    });
  };

  const fitToContainer = () => {
    patch({ width: 100, height: 100, scale: 1, offsetX: 0, offsetY: 0, posX: 50, posY: 50, fit: "contain" });
  };

  const resetSize = () => {
    patch({ width: 100, height: 100, scale: 1, offsetX: 0, offsetY: 0 });
  };

  const resetAll = () => {
    onChange({ ...defaults });
  };

  if (!src?.trim()) return null;

  return (
    <div className="rounded-xl border border-ink/15 bg-[#fafbfa]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-ink/85 transition hover:bg-ink/5"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal size={14} />
          {label}
        </span>
        <span className="flex items-center gap-2 text-ink/55">
          <span className="font-mono text-[11px]">
            {adj.fit} · {adj.scale}x
          </span>
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-ink/10 p-3.5">
          {/* Live crop/positioning preview */}
          <div className={`relative w-full overflow-hidden rounded-lg border border-ink/15 bg-[#f2f0e8] ${aspectClass}`}>
            <img src={src} alt={alt} style={getImageStyle(adj, defaults)} />
          </div>

          {/* Display fit modes */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/60">Image Display (Fit)</p>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-white p-1 border border-ink/10">
              {FIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => patch({ fit: opt.value })}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    adj.fit === opt.value ? "bg-ink text-white shadow-sm" : "text-ink/70 hover:bg-ink/5"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sizing sliders */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/60">Sizing &amp; Zoom</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={fitToContainer}
                  className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-white px-2 py-1 text-[11px] font-semibold hover:bg-ink/5"
                >
                  <Maximize2 size={11} /> Fit Container
                </button>
                <button
                  type="button"
                  onClick={resetSize}
                  className="rounded-md border border-ink/15 bg-white px-2 py-1 text-[11px] font-semibold hover:bg-ink/5"
                >
                  Original Size
                </button>
              </div>
            </div>

            <SliderRow
              label="Width"
              value={adj.width}
              min={50}
              max={200}
              step={1}
              unit="%"
              onChange={(width) => patch({ width })}
            />
            <SliderRow
              label="Height"
              value={adj.height}
              min={50}
              max={200}
              step={1}
              unit="%"
              onChange={(height) => patch({ height })}
            />
            <SliderRow
              label="Zoom / Scale"
              value={adj.scale}
              min={0.5}
              max={3}
              step={0.05}
              unit="x"
              onChange={(scale) => patch({ scale })}
            />
          </div>

          {/* Positioning & alignment */}
          <div className="space-y-2.5 border-t border-ink/10 pt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/60">
              <Move size={12} /> Positioning &amp; Crop
            </p>

            <SliderRow
              label="Horizontal (X)"
              value={adj.posX}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(posX) => patch({ posX })}
            />
            <SliderRow
              label="Vertical (Y)"
              value={adj.posY}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(posY) => patch({ posY })}
            />

            {/* Quick alignment grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: "Left", x: 0 },
                  { label: "Ctr", x: 50 },
                  { label: "Right", x: 100 },
                ].map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => patch({ posX: a.x, offsetX: 0 })}
                    className={`rounded-md border px-1.5 py-1 text-[11px] font-semibold ${
                      adj.posX === a.x && adj.offsetX === 0
                        ? "border-ink bg-ink text-white"
                        : "border-ink/15 bg-white text-ink/75 hover:bg-ink/5"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: "Top", y: 0 },
                  { label: "Mid", y: 50 },
                  { label: "Bot", y: 100 },
                ].map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => patch({ posY: a.y, offsetY: 0 })}
                    className={`rounded-md border px-1.5 py-1 text-[11px] font-semibold ${
                      adj.posY === a.y && adj.offsetY === 0
                        ? "border-ink bg-ink text-white"
                        : "border-ink/15 bg-white text-ink/75 hover:bg-ink/5"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Arrow nudge pad */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => nudge(-10, 0)}
                  aria-label="Move image left"
                  className="rounded-md border border-ink/15 bg-white p-1.5 hover:bg-ink/5"
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => nudge(10, 0)}
                  aria-label="Move image right"
                  className="rounded-md border border-ink/15 bg-white p-1.5 hover:bg-ink/5"
                >
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => nudge(0, -10)}
                  aria-label="Move image up"
                  className="rounded-md border border-ink/15 bg-white p-1.5 hover:bg-ink/5"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => nudge(0, 10)}
                  aria-label="Move image down"
                  className="rounded-md border border-ink/15 bg-white p-1.5 hover:bg-ink/5"
                >
                  <ArrowDown size={14} />
                </button>
                <span className="ml-1.5 font-mono text-[11px] text-ink/55">
                  ({adj.offsetX}px, {adj.offsetY}px)
                </span>
              </div>

              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 rounded-md border border-tomato/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-tomato hover:bg-tomato/10"
              >
                <RotateCcw size={12} /> Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (n: number) => void;
}) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)_52px] items-center gap-2">
      <span className="text-xs font-medium text-ink/75">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-ink"
      />
      <span className="text-right font-mono text-[11px] text-ink/70">
        {value}
        {unit}
      </span>
    </div>
  );
}
