import { useMemo, useState } from "react";
import { Crown, Grid2x2, Sparkles, Undo2, ZoomIn } from "lucide-react";
import { PHOTOS, PRESETS, presetThumbOf, trackBackground, type SliderDef } from "../data";
import { cn } from "../utils/cn";

const DEMO_SLIDERS: (SliderDef & { value: number })[] = [
  { key: "brightness", label: "Brightness", min: -50, max: 50, track: "blue", value: 6 },
  { key: "saturation", label: "Saturation", min: -50, max: 50, track: "saturation", value: 18 },
  { key: "temperature", label: "Temperature", min: -50, max: 50, track: "temperature", value: 8 },
];

const fmt = (v: number) => (v > 0 ? `+${v}` : `${v}`);

/**
 * A live, miniature version of the real studio: working adjustment sliders,
 * preset thumbnails and the rule-of-thirds grid — skinned exactly like the app.
 */
export default function StudioDemo() {
  const photo = PHOTOS[2]; // alpine_lake
  const [sliders, setSliders] = useState(DEMO_SLIDERS);
  const [preset, setPreset] = useState("vivid");

  const move = (key: string, v: number) =>
    setSliders((s) => s.map((d) => (d.key === key ? { ...d, value: v } : d)));

  const filterCss = useMemo(() => {
    const p = PRESETS.find((x) => x.id === preset);
    const base = p && p.thumbFilter !== "none" ? `${p.thumbFilter} ` : "";
    const b = sliders[0].value;
    const s = sliders[1].value;
    const t = sliders[2].value;
    return (
      base +
      `brightness(${100 + b}%) saturate(${100 + s}%) hue-rotate(${(t * 0.4).toFixed(1)}deg)`
    );
  }, [sliders, preset]);

  return (
    <div className="relative">
      {/* glow behind the window */}
      <div className="absolute -inset-6 rounded-[36px] bg-accent/25 blur-3xl" aria-hidden />

      <div className="relative glass glass-sheen border border-linelight rounded-[22px] overflow-hidden">
        {/* window chrome */}
        <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57] shadow-inner" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e] shadow-inner" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28c840] shadow-inner" />
            </div>
            <span className="hidden sm:inline text-[11px] font-medium text-dim truncate">
              PixStudio — alpine_lake.jpg
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="clay clay-sm h-6 px-2 rounded-[9px] flex items-center gap-1 text-[10.5px] text-dim tabular-nums">
              <ZoomIn size={11} /> 100%
            </span>
            <span className="clay clay-sm h-6 px-2 rounded-[9px] flex items-center justify-center text-dim">
              <Undo2 size={11} />
            </span>
            <span className="h-6 px-2 rounded-[9px] flex items-center justify-center btn-accent border-transparent">
              <Grid2x2 size={11} />
            </span>
          </div>
        </div>

        {/* canvas */}
        <div className="relative p-3 pb-0">
          <div className="relative overflow-hidden rounded-[14px] border border-line bg-black/20 aspect-[16/10]">
            <img
              src={photo.src}
              alt="Alpine lake edited in PixStudio"
              className="w-full h-full object-cover"
              style={{ filter: filterCss }}
            />
            {/* rule-of-thirds grid, like the studio's grid tool */}
            <div className="absolute inset-0 pointer-events-none opacity-70">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-accent/70 shadow-[0_0_0_0.5px_rgba(255,255,255,0.55)]" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-accent/70 shadow-[0_0_0_0.5px_rgba(255,255,255,0.55)]" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-accent/70 shadow-[0_0_0_0.5px_rgba(255,255,255,0.55)]" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-accent/70 shadow-[0_0_0_0.5px_rgba(255,255,255,0.55)]" />
            </div>
          </div>

          {/* floating result chips */}
          <div className="absolute -left-2 top-8 float-slow">
            <span className="clay-sm flex items-center gap-1.5 px-2.5 py-1.5 text-[10.5px] font-semibold text-ink-strong bg-[var(--glass-tint-a)] backdrop-blur-md border border-linelight shadow-[0_8px_20px_var(--clay-drop)]">
              <Sparkles size={11} className="text-accent" />
              Auto Enhance
              <span className="tabular-nums opacity-70">+18</span>
            </span>
          </div>
          <div className="absolute -right-2 bottom-10 float-slower">
            <span className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold text-white btn-accent border-transparent shadow-lg">
              <Crown size={11} className="text-amber-300" />
              Golden Hour
            </span>
          </div>
        </div>

        {/* live adjustment sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3 px-4 pt-3.5 pb-1">
          {sliders.map((d) => (
            <label key={d.key} className="block">
              <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
                {d.label}
                <span className="tabular-nums text-accent font-bold">{fmt(d.value)}</span>
              </span>
              <input
                type="range"
                className="slider mt-1.5"
                min={d.min}
                max={d.max}
                step={1}
                value={d.value}
                onChange={(e) => move(d.key, Number(e.target.value))}
                style={{ background: trackBackground(d, d.value) }}
              />
            </label>
          ))}
        </div>

        {/* preset strip */}
        <div className="flex items-center gap-2 px-4 pt-3 pb-4 overflow-x-auto">
          {PRESETS.map((p) => {
            const on = p.id === preset;
            return (
              <button
                key={p.id}
                onClick={() => setPreset(p.id)}
                title={p.label}
                className={cn(
                  "shrink-0 flex flex-col items-center gap-1 rounded-xl p-1 transition-all duration-200",
                  on ? "clay-accent" : "clay clay-sm hover:-translate-y-0.5"
                )}
              >
                <span
                  className="block w-11 h-9 rounded-lg overflow-hidden border border-white/40"
                  style={{ boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}
                >
                  <img
                    src={presetThumbOf(photo.src)}
                    alt=""
                    className="w-full h-full object-cover"
                    style={{ filter: p.thumbFilter === "none" ? undefined : p.thumbFilter }}
                  />
                </span>
                <span
                  className={cn(
                    "text-[9px] font-semibold tracking-[0.04em]",
                    on ? "text-white" : "text-dim"
                  )}
                >
                  {p.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* caption under the mock */}
      <p className="mt-3 text-center text-[11.5px] text-faint">
        That's the real studio — drag the sliders, tap a preset.
      </p>
    </div>
  );
}
