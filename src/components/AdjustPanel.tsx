import { useEffect, useRef, useState } from "react";
import {
  Sun,
  Contrast,
  CircleDot,
  Thermometer,
  Droplet,
  Triangle,
  RefreshCcw,
  ChevronDown,
  Upload,
  LoaderCircle,
  Settings,
  Sparkles,
  Crown,
  Check,
} from "lucide-react";
import {
  Filters,
  PhotoItem,
  Preset,
  PRESETS,
  SLIDERS,
  SliderDef,
  AI_OPS,
  AiOp,
  trackBackground,
  presetThumbOf,
  cssFilter,
} from "../data";
import { cn } from "../utils/cn";

/* ------------------------------ slider icons ------------------------------ */

const SLIDER_ICONS: Record<keyof Filters, React.ReactNode> = {
  brightness: <Sun size={16} />,
  contrast: <Contrast size={16} />,
  saturation: <CircleDot size={16} />,
  temperature: <Thermometer size={16} />,
  tint: <Droplet size={16} />,
  vibrance: <Triangle size={16} />,
  sharpness: <Triangle size={16} fill="currentColor" />,
};

/* ------------------------------- slider row -------------------------------- */

interface RowProps {
  def: SliderDef;
  value: number;
  disabled: boolean;
  onLive: (key: keyof Filters, v: number) => void;
  onCommit: (key: keyof Filters, v: number) => void;
}

function SliderRow({ def, value, disabled, onLive, onCommit }: RowProps) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(String(value));
  }, [value, focused]);

  const commitText = () => {
    let v = parseInt(text, 10);
    if (isNaN(v)) v = 0;
    v = Math.max(def.min, Math.min(def.max, v));
    setText(String(v));
    onCommit(def.key, v);
  };

  const changed = value !== 0;

  return (
    <div className={cn("flex items-center gap-2 group", disabled && "opacity-40 pointer-events-none")}>
      <div className={cn("w-[18px] flex items-center justify-center shrink-0 transition-colors", changed ? "text-accent" : "text-dim group-hover:text-accent")}>
        {SLIDER_ICONS[def.key]}
      </div>
      <span className="text-[10.5px] text-dim w-[64px] shrink-0">{def.label}</span>
      <div className="flex-1 flex items-center">
        <input
          type="range"
          className="slider"
          min={def.min}
          max={def.max}
          value={value}
          style={{ background: trackBackground(def, value) }}
          onChange={(e) => onLive(def.key, parseInt(e.target.value, 10))}
          onPointerUp={() => onCommit(def.key, value)}
          onKeyUp={() => onCommit(def.key, value)}
        />
      </div>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          commitText();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        onChange={(e) => setText(e.target.value.replace(/[^0-9-]/g, ""))}
        className={cn(
          "nospin w-[34px] h-[24px] clay-inset border rounded-md text-ink-strong text-[11.5px] text-center outline-none shrink-0 tabular-nums transition-colors",
          changed ? "border-accent/50" : "border-line focus:border-accent"
        )}
      />
    </div>
  );
}

/* ------------------------------- main panel -------------------------------- */

export type ExportFormat = "JPG" | "PNG" | "WEBP";
export type ExportQuality = "High" | "Medium" | "Ultra";

interface AdjustPanelProps {
  collapsed: boolean;
  toolPane?: React.ReactNode;
  filters: Filters;
  onLive: (key: keyof Filters, v: number) => void;
  onCommit: (key: keyof Filters, v: number) => void;
  activePreset: string | null;
  onApplyPreset: (p: Preset) => void;
  onReset: () => void;
  photo: PhotoItem;
  dims: { w: number; h: number };
  exporting: boolean;
  lastExport: string | null;
  onExport: (format: ExportFormat, quality: ExportQuality) => void;
  onRunAi: (op: AiOp) => void;
  processing: boolean;
  onNotify: (msg: string, detail?: string) => void;
}

const TABS = ["Adjust", "Filters", "AI", "Properties"];
const FORMATS: ExportFormat[] = ["JPG", "PNG", "WEBP"];
const QUALITIES: ExportQuality[] = ["High", "Medium", "Ultra"];

export default function AdjustPanel({
  collapsed,
  toolPane,
  filters,
  onLive,
  onCommit,
  activePreset,
  onApplyPreset,
  onReset,
  photo,
  dims,
  exporting,
  lastExport,
  onExport,
  onRunAi,
  processing,
  onNotify,
}: AdjustPanelProps) {
  const [tab, setTab] = useState("Adjust");
  const [format, setFormat] = useState<ExportFormat>("JPG");
  const [quality, setQuality] = useState<ExportQuality>("High");
  const [openMenu, setOpenMenu] = useState<"format" | "quality" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);

  const aspect =
    dims.w && dims.h
      ? (() => {
          const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
          const d = g(dims.w, dims.h);
          return `${dims.w / d}:${dims.h / d}`;
        })()
      : "—";

  const estimate = (() => {
    if (!dims.w) return "—";
    const px = dims.w * dims.h;
    const qf = quality === "Ultra" ? 0.42 : quality === "High" ? 0.24 : 0.13;
    const ff = format === "PNG" ? 0.9 : format === "WEBP" ? 0.62 : 1;
    const mb = (px * qf * ff) / 1e6;
    return `~ ${mb < 1 ? (mb * 1024).toFixed(0) + " KB" : mb.toFixed(1) + " MB"}`;
  })();

  const activePresetLabel = PRESETS.find((p) => p.id === activePreset)?.label ?? "Custom";
  const adjustedCount = Object.values(filters).filter((v) => v !== 0).length;

  return (
    <aside
      className={cn(
        "glass-panel border-l z-10 enter e-right shrink-0 overflow-hidden transition-[width,border-color] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        collapsed ? "w-0 border-l-transparent" : "w-[248px] xl:w-[286px] border-l-line"
      )}
      style={{ ["--d" as never]: "160ms" }}
    >
      <div
        className={cn(
          "w-[248px] xl:w-[286px] h-full flex flex-col justify-between transition-opacity duration-250",
          collapsed ? "opacity-0" : "opacity-100 delay-200"
        )}
      >
      {/* ------------------------------ scrollable ------------------------------ */}
      <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-3 min-h-0">
        {toolPane && <div className="enter e-right">{toolPane}</div>}

        {/* tabs header */}
        <div className={cn("flex items-center justify-between border-b border-linedark pb-2.5", toolPane && "hidden")}>
          <div className="flex items-center gap-3">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "text-[11.5px] cursor-pointer relative pb-1.5 transition-colors duration-150",
                  tab === t ? "text-ink-strong font-semibold" : "text-faint hover:text-accent font-medium"
                )}
              >
                {t}
                {tab === t && (
                  <span className="absolute -bottom-[11px] left-0 w-full h-[2px] bg-accent rounded-sm" />
                )}
              </button>
            ))}
          </div>
          <button
            onClick={onReset}
            title="Reset all adjustments"
            className="text-faint hover:text-accent transition-all duration-300 hover:rotate-[-180deg]"
          >
            <RefreshCcw size={15} />
          </button>
        </div>

        {/* ------------------------------ ADJUST TAB ------------------------------ */}
        {!toolPane && tab === "Adjust" && (
          <>
            <div className="flex flex-col gap-2.5 mt-0.5">
              {SLIDERS.map((def) => (
                <SliderRow
                  key={def.key}
                  def={def}
                  value={filters[def.key]}
                  disabled={processing}
                  onLive={onLive}
                  onCommit={onCommit}
                />
              ))}
            </div>

            <div className="mt-2.5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11.5px] font-semibold text-ink-strong">Presets</span>
                <button
                  onClick={() => setTab("Filters")}
                  className="text-[11px] text-faint hover:text-accent transition-colors"
                >
                  View All &gt;
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {PRESETS.map((p) => (
                  <button key={p.id} onClick={() => onApplyPreset(p)} className="flex flex-col items-center gap-1.5 group">
                    <span
                      className={cn(
                        "w-full aspect-square rounded-md overflow-hidden border-[1.5px] transition-all duration-200",
                        activePreset === p.id
                          ? "border-[#0099ff] shadow-[0_0_10px_rgba(0,153,255,0.6)]"
                          : "border-transparent group-hover:border-linelight group-hover:-translate-y-0.5"
                      )}
                    >
                      <img
                        src={photo.src.startsWith("blob:") ? photo.src : presetThumbOf(photo.src)}
                        alt={p.label}
                        draggable={false}
                        className="w-full h-full object-cover"
                        style={{ filter: p.thumbFilter }}
                      />
                    </span>
                    <span
                      className={cn(
                        "text-[10px] text-center leading-none transition-colors",
                        activePreset === p.id ? "text-ink-strong" : "text-dim group-hover:text-accent"
                      )}
                    >
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ------------------------------ FILTERS TAB ------------------------------ */}
        {!toolPane && tab === "Filters" && (
          <div className="grid grid-cols-2 gap-2.5 mt-1">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => onApplyPreset(p)}
                className={cn(
                  "rounded-xl overflow-hidden border text-left transition-all duration-200 group glass",
                  activePreset === p.id
                    ? "border-[#0099ff] shadow-[0_0_12px_rgba(0,153,255,0.5)]"
                    : "border-line hover:border-linelight hover:-translate-y-0.5"
                )}
              >
                <div className="relative">
                  <img
                    src={photo.src.startsWith("blob:") ? photo.src : presetThumbOf(photo.src)}
                    alt={p.label}
                    draggable={false}
                    className="w-full h-[70px] object-cover"
                    style={{ filter: p.thumbFilter }}
                  />
                  {activePreset === p.id && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full btn-accent flex items-center justify-center">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </div>
                <div className="px-2.5 py-2 flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-ink-strong">{p.label}</span>
                  <span className="text-[9.5px] text-faint group-hover:text-accent transition-colors">Apply</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* -------------------------------- AI TAB -------------------------------- */}
        {!toolPane && tab === "AI" && (
          <div className="flex flex-col gap-2.5 mt-1">
            {AI_OPS.map((op) => (
              <button
                key={op.id}
                onClick={() => onRunAi(op)}
                disabled={processing}
                className="flex items-center gap-3 p-3 rounded-xl glass border border-line hover:border-accent/50 transition-all duration-200 text-left group disabled:opacity-50"
              >
                <span className="w-9 h-9 rounded-xl btn-accent flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <Sparkles size={16} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold text-ink-strong">{op.label}</span>
                    {op.pro && <Crown size={11} className="text-amber-500" />}
                  </span>
                  <span className="block text-[10.5px] text-faint mt-0.5 truncate">{op.desc}</span>
                </span>
                <ChevronDown size={14} className="text-faint -rotate-90 group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
            <p className="text-[10px] text-faint/80 leading-relaxed px-1 mt-1">
              Neural operations run on-device preview. Full-resolution AI passes require PixStudio Pro.
            </p>
          </div>
        )}

        {/* ---------------------------- PROPERTIES TAB ---------------------------- */}
        {!toolPane && tab === "Properties" && (
          <div className="flex flex-col gap-3 mt-1">
            <div className="rounded-xl overflow-hidden border border-line glass">
              <img
                src={photo.src.startsWith("blob:") ? photo.src : presetThumbOf(photo.src)}
                alt="preview"
                draggable={false}
                className="w-full h-[88px] object-cover"
                style={{ filter: cssFilter(filters) }}
              />
            </div>
            <div className="rounded-xl glass border border-line divide-y divide-linedark text-[12px]">
              {[
                ["File name", photo.name],
                ["Format", `${format} Image`],
                ["Dimensions", dims.w ? `${dims.w} × ${dims.h} px` : "—"],
                ["Aspect ratio", aspect],
                ["Color space", "sRGB IEC61966-2.1"],
                ["Preset", activePresetLabel],
                ["Adjustments", `${adjustedCount} of 7 modified`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-faint">{k}</span>
                  <span className="text-dim font-medium text-right max-w-[170px] truncate">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ------------------------------ export block ----------------------------- */}
      <div className="glass border-t border-line p-2.5 px-3 flex flex-col gap-2 relative">
        <button
          onClick={() => onExport(format, quality)}
          disabled={exporting}
          className="btn-accent border-none h-[36px] rounded-lg text-white font-semibold text-[12px] flex items-center justify-between px-4 transition-all duration-150 hover:brightness-110 active:scale-[0.985] disabled:opacity-70 disabled:pointer-events-none shadow-[0_4px_14px_rgba(0,132,255,0.35)]"
        >
          <span className="flex items-center gap-2">
            {exporting ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} strokeWidth={2.5} />}
            {exporting ? "Exporting…" : "Export"}
          </span>
          <span className="flex items-center">
            <span className="w-px h-[18px] bg-black/15 mx-2" />
            <ChevronDown size={14} />
          </span>
        </button>

        <div ref={menuRef} className="flex items-center gap-2 relative">
          {/* format pill */}
          <div className="relative flex-1">
            <button
              onClick={() => setOpenMenu(openMenu === "format" ? null : "format")}
              className="w-full h-7 clay clay-sm text-dim text-[11px] px-2 flex items-center justify-between hover:border-linelight hover:text-accent transition-colors"
            >
              {format}
              <ChevronDown size={12} className={cn("transition-transform duration-200", openMenu === "format" && "rotate-180")} />
            </button>
            {openMenu === "format" && (
              <div className="absolute bottom-[36px] left-0 right-0 glass border border-linelight rounded-xl shadow-[0_12px_32px_rgba(91,45,165,0.6)] py-1 z-50 toast-pop">
                {FORMATS.map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFormat(f);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-[11.5px] transition-colors",
                      format === f ? "text-accent font-semibold" : "text-dim hover:text-accent hover:bg-accent/10"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* quality pill */}
          <div className="relative flex-1">
            <button
              onClick={() => setOpenMenu(openMenu === "quality" ? null : "quality")}
              className="w-full h-7 clay clay-sm text-dim text-[11px] px-2 flex items-center justify-between hover:border-linelight hover:text-accent transition-colors"
            >
              {quality === "High" ? "High Quality" : quality === "Medium" ? "Medium" : "Ultra"}
              <ChevronDown size={12} className={cn("transition-transform duration-200", openMenu === "quality" && "rotate-180")} />
            </button>
            {openMenu === "quality" && (
              <div className="absolute bottom-[36px] left-0 right-0 glass border border-linelight rounded-xl shadow-[0_12px_32px_rgba(91,45,165,0.6)] py-1 z-50 toast-pop">
                {QUALITIES.map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      setQuality(q);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-[11.5px] transition-colors",
                      quality === q ? "text-accent font-semibold" : "text-dim hover:text-accent hover:bg-accent/10"
                    )}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-faint px-0.5">
          <div className="flex items-center gap-4 tabular-nums">
            <span>{dims.w ? `${dims.w} × ${dims.h}` : `${photo.width} × ${photo.height}`}</span>
            <span className="transition-colors">{lastExport ?? estimate}</span>
          </div>
          <button
            className="text-faint hover:text-accent transition-colors"
            title="Export settings"
            onClick={() => onNotify("Export settings", "Color profile, metadata & naming presets.")}
          >
            <Settings size={14} />
          </button>
        </div>
      </div>
      </div>
    </aside>
  );
}
