import {
  X,
  Check,
  RefreshCcw,
  Sparkles,
  Type as TypeIcon,
  Shapes,
  Bold,
  Italic,
  Sun,
  Upload,
  Trash2,
} from "lucide-react";
import {
  BasicEditAction,
  BRUSH_COLORS,
  CropRect,
  EFFECTS,
  ELEMENT_SHAPES,
  ElementSpec,
  FONTS,
  TextSpec,
} from "../data";
import type { CustomFont } from "../fonts";
import { cn } from "../utils/cn";

interface CreativePaneProps {
  pane: string;
  busy: boolean;
  rect: CropRect;
  natural: { w: number; h: number };
  effectId: string;
  setEffectId: (id: string) => void;
  amount: number;
  setAmount: (v: number) => void;
  text: TextSpec;
  setText: (t: TextSpec) => void;
  element: ElementSpec;
  setElement: (e: ElementSpec) => void;
  customFonts: CustomFont[];
  onUploadFont: (file: File) => void;
  onRemoveFont: (id: string) => void;
  onAction: (a: BasicEditAction) => void;
  onClose: () => void;
}

const ICONS: Record<string, typeof Sparkles> = {
  Effects: Sparkles,
  Text: TypeIcon,
  Elements: Shapes,
};

const HINTS: Record<string, string> = {
  Effects: "Preview live on canvas, then bake it in.",
  Text: "Drag the frame on the image to place your text.",
  Elements: "Drag the frame to size and position the shape.",
};

export default function CreativePane(p: CreativePaneProps) {
  const Icon = ICONS[p.pane] ?? Sparkles;
  const isEffects = p.pane === "Effects";
  const isText = p.pane === "Text";
  const isElements = p.pane === "Elements";

  const chip =
    "h-[26px] px-2 clay clay-sm text-[10.5px] font-medium text-dim hover:text-accent hover:border-linelight hover:text-accent transition-all duration-150 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none";
  const chipOn =
    "h-[26px] px-2 clay-accent text-[10.5px] font-semibold text-white flex items-center justify-center gap-1.5";

  const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="text-[9.5px] font-medium text-faint uppercase tracking-[0.08em]">{children}</span>
  );

  const Swatches = ({ value, onPick }: { value: string; onPick: (c: string) => void }) => (
    <div className="flex flex-wrap gap-1.5">
      {BRUSH_COLORS.map((c) => (
        <button
          key={c}
          onClick={() => onPick(c)}
          className={cn(
            "w-6 h-6 rounded border-2 transition-transform hover:scale-110",
            value === c ? "border-accent shadow-[0_0_10px_rgba(0,153,255,0.55)]" : "border-line"
          )}
          style={{ background: c }}
        />
      ))}
      <label
        className="w-6 h-6 rounded border-2 border-line grid place-items-center cursor-pointer overflow-hidden"
        title="Custom colour"
        style={{ background: "conic-gradient(#ff3b30,#f6d365,#34c759,#0084ff,#c026d3,#ff3b30)" }}
      >
        <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="opacity-0 w-full h-full cursor-pointer" />
      </label>
    </div>
  );

  const allFonts = [...FONTS, ...p.customFonts];
  const effect = EFFECTS.find((e) => e.id === p.effectId) ?? EFFECTS[0];
  const rectPx = { w: Math.round(p.rect.w * p.natural.w), h: Math.round(p.rect.h * p.natural.h) };

  const canApply =
    !p.busy &&
    ((isEffects && p.effectId !== "none") ||
      (isText && p.text.value.trim().length > 0) ||
      isElements);

  return (
    <div className="flex flex-col gap-2.5">
      {/* header */}
      <div className="flex items-center justify-between border-b border-linedark pb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-[10px] btn-accent flex items-center justify-center">
            <Icon size={14} />
          </span>
          <span className="flex flex-col">
            <span className="text-[12px] font-semibold text-ink-strong leading-tight">{p.pane}</span>
            <span className="text-[10px] text-faint leading-tight">Workspace options</span>
          </span>
        </div>
        <button
          onClick={p.onClose}
          title="Close"
          className="w-6 h-6 clay clay-sm text-faint hover:text-accent flex items-center justify-center transition-colors"
        >
          <X size={13} />
        </button>
      </div>

      <p className="text-[10.5px] text-faint leading-relaxed -mt-1">{HINTS[p.pane]}</p>

      {!isEffects && (
        <div className="rounded-lg glass border border-line px-2.5 py-1.5 flex items-center justify-between">
          <span className="text-[10.5px] text-faint">Placement</span>
          <span className="text-[11.5px] font-semibold text-ink-strong tabular-nums">
            {rectPx.w} × {rectPx.h}
          </span>
        </div>
      )}

      {/* ------------------------------- EFFECTS ------------------------------- */}
      {isEffects && (
        <div className="flex flex-col gap-2">
          <Label>Effect</Label>
          <div className="grid grid-cols-3 gap-1.5">
            {EFFECTS.map((e) => (
              <button key={e.id} className={p.effectId === e.id ? chipOn : chip} onClick={() => p.setEffectId(e.id)}>
                {e.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mt-1">
            <Label>Intensity</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.amount}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min={0}
            max={100}
            value={p.amount}
            disabled={p.effectId === "none"}
            onChange={(e) => p.setAmount(parseInt(e.target.value, 10))}
            style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
          />
        </div>
      )}

      {/* --------------------------------- TEXT -------------------------------- */}
      {isText && (
        <div className="flex flex-col gap-2">
          <Label>Content</Label>
          <textarea
            rows={2}
            value={p.text.value}
            onChange={(e) => p.setText({ ...p.text, value: e.target.value })}
            placeholder="Type something…"
            className="w-full clay-inset text-ink-strong text-[12px] px-2.5 py-2 outline-none focus:border-accent resize-none leading-snug"
          />

          <div className="flex items-center justify-between">
            <Label>Typeface</Label>
            <span className="text-[10px] text-faint">{allFonts.length} fonts</span>
          </div>
          <div className="max-h-[150px] overflow-y-auto clay-inset p-1 flex flex-col gap-1">
            {allFonts.map((f) => {
              const on = p.text.font === f.id;
              const custom = "data" in f;
              return (
                <div
                  key={f.id}
                  onClick={() => p.setText({ ...p.text, font: f.id })}
                  className={cn(
                    "group w-full px-2 py-1 rounded flex items-center justify-between gap-1.5 transition-all duration-150 border text-left cursor-pointer",
                    on
                      ? "btn-accent border-[#00a2ff] text-white"
                      : "bg-transparent border-transparent text-dim hover:text-accent"
                  )}
                >
                  <span className="text-[13px] leading-none truncate" style={{ fontFamily: f.stack }}>
                    {p.text.value.trim() ? p.text.value.split("\n")[0].slice(0, 14) : "Aa Bb Cc"}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {custom && (
                      <span
                        className={cn(
                          "text-[8px] px-1 py-px rounded border",
                          on ? "border-white/40 text-dim" : "border-linelight text-faint"
                        )}
                      >
                        MINE
                      </span>
                    )}
                    <span className={cn("text-[9.5px]", on ? "text-white/75" : "text-faint")}>{f.label}</span>
                    {custom && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          p.onRemoveFont(f.id);
                        }}
                        title="Remove font"
                        className={cn(
                          "w-4 h-4 rounded flex items-center justify-center transition-opacity",
                          on ? "text-dim hover:text-accent" : "text-faint opacity-0 group-hover:opacity-100 hover:text-red-300"
                        )}
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <label className="w-full h-8 rounded-xl border border-dashed border-linelight glass text-[11px] font-medium text-dim hover:text-accent hover:border-accent/60 transition-all cursor-pointer flex items-center justify-center gap-1.5">
            <Upload size={12} /> Upload custom font
            <input
              type="file"
              accept=".ttf,.otf,.woff,.woff2,font/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) p.onUploadFont(f);
                e.target.value = "";
              }}
            />
          </label>

          <div className="flex items-center justify-between">
            <Label>Size</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.text.size}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min={2}
            max={30}
            value={p.text.size}
            onChange={(e) => p.setText({ ...p.text, size: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
          />

          <div className="grid grid-cols-3 gap-1.5">
            <button
              className={p.text.weight >= 700 ? chipOn : chip}
              onClick={() => p.setText({ ...p.text, weight: p.text.weight >= 700 ? 400 : 700 })}
            >
              <Bold size={12} /> Bold
            </button>
            <button className={p.text.italic ? chipOn : chip} onClick={() => p.setText({ ...p.text, italic: !p.text.italic })}>
              <Italic size={12} /> Italic
            </button>
            <button className={p.text.shadow ? chipOn : chip} onClick={() => p.setText({ ...p.text, shadow: !p.text.shadow })}>
              <Sun size={12} /> Shadow
            </button>
          </div>

          <Label>Colour</Label>
          <Swatches value={p.text.color} onPick={(c) => p.setText({ ...p.text, color: c })} />
        </div>
      )}

      {/* ------------------------------- ELEMENTS ------------------------------ */}
      {isElements && (
        <div className="flex flex-col gap-2">
          <Label>Shape</Label>
          <div className="grid grid-cols-3 gap-1.5">
            {ELEMENT_SHAPES.map((s) => (
              <button key={s.id} className={p.element.shape === s.id ? chipOn : chip} onClick={() => p.setElement({ ...p.element, shape: s.id })}>
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-1">
            <button
              className={p.element.filled ? chipOn : chip}
              onClick={() => p.setElement({ ...p.element, filled: true })}
            >
              Filled
            </button>
            <button
              className={!p.element.filled ? chipOn : chip}
              onClick={() => p.setElement({ ...p.element, filled: false })}
            >
              Outline
            </button>
          </div>

          <div className="flex items-center justify-between">
            <Label>Stroke</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.element.stroke}px</span>
          </div>
          <input
            type="range"
            className="slider"
            min={1}
            max={40}
            value={p.element.stroke}
            onChange={(e) => p.setElement({ ...p.element, stroke: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
          />

          <div className="flex items-center justify-between">
            <Label>Opacity</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.element.opacity}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min={10}
            max={100}
            value={p.element.opacity}
            onChange={(e) => p.setElement({ ...p.element, opacity: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#18253a,#25a7ff)" }}
          />

          <Label>Colour</Label>
          <Swatches value={p.element.color} onPick={(c) => p.setElement({ ...p.element, color: c })} />
        </div>
      )}

      {/* ------------------------------- actions ------------------------------- */}
      <div className="flex items-center gap-1.5 pt-2 border-t border-linedark">
        <button
          disabled={!canApply}
          onClick={() => {
            if (isEffects) p.onAction({ type: "effect", css: effect.css(p.amount), label: effect.label });
            if (isText) p.onAction({ type: "text", rect: p.rect, spec: p.text });
            if (isElements) p.onAction({ type: "element", rect: p.rect, spec: p.element });
          }}
          className="flex-1 h-8 btn-accent text-[11.5px] font-semibold text-white flex items-center justify-center gap-1.5 hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none"
        >
          <Check size={14} /> Apply {isEffects ? "Effect" : isText ? "Text" : "Shape"}
        </button>
        <button
          disabled={p.busy}
          onClick={() => p.onAction({ type: "reset" })}
          className="h-8 px-2.5 clay clay-sm !bg-red-500/15 border border-red-400/25 text-[11.5px] font-medium text-red-200 hover:text-accent hover:border-red-300/45 hover:bg-red-500/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
        >
          <RefreshCcw size={12} /> Reset
        </button>
      </div>
    </div>
  );
}
