import {
  X,
  Check,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Crop as CropIcon,
  Scaling,
  BoxSelect,
  Brush as BrushIcon,
  Eraser as EraserIcon,
  Link2,
  Link2Off,
  RefreshCcw,
  PaintBucket,
  Undo2,
} from "lucide-react";
import { BasicEditAction, BRUSH_COLORS, CROP_RATIOS, CropRect } from "../data";
import { cn } from "../utils/cn";

export interface BrushState {
  size: number;
  color: string;
  opacity: number;
}

interface ToolPaneProps {
  tool: string;
  natural: { w: number; h: number };
  busy: boolean;
  rect: CropRect;
  ratioId: string;
  onRatio: (id: string) => void;
  angle: number;
  setAngle: (a: number) => void;
  rw: number;
  rh: number;
  setWidth: (v: number) => void;
  setHeight: (v: number) => void;
  linked: boolean;
  setLinked: (v: boolean) => void;
  brush: BrushState;
  setBrush: (b: BrushState) => void;
  strokeCount: number;
  onAction: (a: BasicEditAction) => void;
  onCommitPaint: () => void;
  onUndoStroke: () => void;
  onClearStrokes: () => void;
  onClose: () => void;
}

const ICONS: Record<string, typeof CropIcon> = {
  Crop: CropIcon,
  Resize: Scaling,
  Rotate: RotateCw,
  Flip: FlipHorizontal2,
  Select: BoxSelect,
  Brush: BrushIcon,
  Eraser: EraserIcon,
};

const HINTS: Record<string, string> = {
  Crop: "Drag the frame or handles on the image.",
  Resize: "Scale live, then apply to bake new pixels.",
  Rotate: "Free angle — canvas expands to fit.",
  Flip: "Mirror the image instantly.",
  Select: "Drag a marquee, then crop or fill it.",
  Brush: "Paint directly on the canvas.",
  Eraser: "Erase pixels to transparency.",
};

export default function ToolPane(p: ToolPaneProps) {
  const Icon = ICONS[p.tool] ?? CropIcon;
  const isCrop = p.tool === "Crop";
  const isResize = p.tool === "Resize";
  const isRotate = p.tool === "Rotate";
  const isFlip = p.tool === "Flip";
  const isSelect = p.tool === "Select";
  const isPaint = p.tool === "Brush" || p.tool === "Eraser";

  const chip =
    "h-[26px] px-2 clay clay-sm text-[10.5px] font-medium text-dim hover:text-accent hover:border-linelight hover:text-accent transition-all duration-150 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none";
  const chipOn =
    "h-[26px] px-2 clay-accent text-[10.5px] font-semibold text-white flex items-center justify-center gap-1.5";

  const rectPx = {
    w: Math.round(p.rect.w * p.natural.w),
    h: Math.round(p.rect.h * p.natural.h),
  };
  const resizeChanged = p.rw !== p.natural.w || p.rh !== p.natural.h;
  const scalePct = p.natural.w ? Math.round((p.rw / p.natural.w) * 100) : 100;

  const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="text-[9.5px] font-medium text-faint uppercase tracking-[0.08em]">{children}</span>
  );

  return (
    <div className="flex flex-col gap-2.5">
      {/* header */}
      <div className="flex items-center justify-between border-b border-linedark pb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-[10px] btn-accent flex items-center justify-center">
            <Icon size={14} />
          </span>
          <span className="flex flex-col">
            <span className="text-[12px] font-semibold text-ink-strong leading-tight">{p.tool}</span>
            <span className="text-[10px] text-faint leading-tight">Tool options</span>
          </span>
        </div>
        <button
          onClick={p.onClose}
          title="Close tool"
          className="w-6 h-6 clay clay-sm text-faint hover:text-accent flex items-center justify-center transition-colors"
        >
          <X size={13} />
        </button>
      </div>

      <p className="text-[10.5px] text-faint leading-relaxed -mt-1">{HINTS[p.tool]}</p>

      {/* live readout */}
      <div className="rounded-lg glass border border-line px-2.5 py-1.5 flex items-center justify-between">
        <span className="text-[10.5px] text-faint">
          {isCrop || isSelect ? "Selection" : isResize ? "Output" : isRotate ? "Angle" : "Source"}
        </span>
        <span className="text-[11.5px] font-semibold text-ink-strong tabular-nums">
          {(isCrop || isSelect) && `${rectPx.w} × ${rectPx.h}`}
          {isResize && `${p.rw} × ${p.rh}`}
          {isRotate && `${p.angle}°`}
          {(isFlip || isPaint) && `${p.natural.w} × ${p.natural.h}`}
        </span>
      </div>

      {/* ------------------------------- CROP ------------------------------- */}
      {isCrop && (
        <div className="flex flex-col gap-2">
          <Label>Aspect ratio</Label>
          <div className="grid grid-cols-5 gap-1.5">
            {CROP_RATIOS.map((r) => (
              <button key={r.id} className={p.ratioId === r.id ? chipOn : chip} onClick={() => p.onRatio(r.id)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------ RESIZE ------------------------------ */}
      {isResize && (
        <div className="flex flex-col gap-2">
          <Label>Dimensions</Label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={p.rw}
              onChange={(e) => p.setWidth(parseInt(e.target.value, 10))}
              className="nospin w-full h-7 clay-inset text-ink-strong text-[11px] text-center outline-none focus:border-accent tabular-nums"
            />
            <button
              onClick={() => p.setLinked(!p.linked)}
              title="Lock aspect ratio"
              className={cn(
                "w-7 h-7 rounded-[10px] border flex items-center justify-center shrink-0 transition-colors",
                p.linked ? "border-accent/60 text-accent bg-accent/10" : "border-line text-faint hover:text-accent"
              )}
            >
              {p.linked ? <Link2 size={13} /> : <Link2Off size={13} />}
            </button>
            <input
              type="number"
              value={p.rh}
              onChange={(e) => p.setHeight(parseInt(e.target.value, 10))}
              className="nospin w-full h-7 clay-inset text-ink-strong text-[11px] text-center outline-none focus:border-accent tabular-nums"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              className="slider"
              min={10}
              max={200}
              value={scalePct}
              onChange={(e) => p.setWidth(Math.round((p.natural.w * parseInt(e.target.value, 10)) / 100))}
              style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
            />
            <span className="text-[11px] text-ink-strong w-10 text-right tabular-nums">{scalePct}%</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[25, 50, 150, 200].map((v) => (
              <button key={v} className={chip} onClick={() => p.setWidth(Math.round((p.natural.w * v) / 100))}>
                {v}%
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------ ROTATE ------------------------------ */}
      {isRotate && (
        <div className="flex flex-col gap-2">
          <Label>Angle</Label>
          <input
            type="range"
            className="slider"
            min={-180}
            max={180}
            value={p.angle}
            onChange={(e) => p.setAngle(parseInt(e.target.value, 10))}
            style={{ background: "linear-gradient(90deg,#18253a,#0076e6,#18253a)" }}
          />
          <div className="grid grid-cols-3 gap-1.5">
            <button className={chip} onClick={() => p.setAngle(p.angle - 90)}>
              <RotateCcw size={12} /> 90°
            </button>
            <button className={chip} onClick={() => p.setAngle(p.angle + 90)}>
              <RotateCw size={12} /> 90°
            </button>
            <button className={chip} onClick={() => p.setAngle(0)}>
              Reset
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------- FLIP ------------------------------- */}
      {isFlip && (
        <div className="grid grid-cols-2 gap-1.5">
          <button disabled={p.busy} className={chip} onClick={() => p.onAction({ type: "flip", axis: "x" })}>
            <FlipHorizontal2 size={12} /> Horizontal
          </button>
          <button disabled={p.busy} className={chip} onClick={() => p.onAction({ type: "flip", axis: "y" })}>
            <FlipVertical2 size={12} /> Vertical
          </button>
        </div>
      )}

      {/* ------------------------------ SELECT ------------------------------ */}
      {isSelect && (
        <div className="flex flex-col gap-2">
          <Label>Fill colour</Label>
          <div className="flex flex-wrap gap-1.5">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => p.setBrush({ ...p.brush, color: c })}
                className={cn(
                  "w-6 h-6 rounded border-2 transition-transform hover:scale-110",
                  p.brush.color === c ? "border-accent shadow-[0_0_10px_rgba(0,153,255,0.55)]" : "border-line"
                )}
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button disabled={p.busy} className={chip} onClick={() => p.onAction({ type: "crop", rect: p.rect })}>
              <CropIcon size={12} /> Crop to it
            </button>
            <button
              disabled={p.busy}
              className={chip}
              onClick={() => p.onAction({ type: "fill", rect: p.rect, color: p.brush.color })}
            >
              <PaintBucket size={12} /> Fill it
            </button>
          </div>
        </div>
      )}

      {/* -------------------------- BRUSH / ERASER -------------------------- */}
      {isPaint && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <Label>Size</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.brush.size}px</span>
          </div>
          <input
            type="range"
            className="slider"
            min={2}
            max={160}
            value={p.brush.size}
            onChange={(e) => p.setBrush({ ...p.brush, size: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
          />

          <div className="flex items-center justify-between">
            <Label>Opacity</Label>
            <span className="text-[11px] text-ink-strong tabular-nums">{p.brush.opacity}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min={10}
            max={100}
            value={p.brush.opacity}
            onChange={(e) => p.setBrush({ ...p.brush, opacity: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#18253a,#25a7ff)" }}
          />

          {p.tool === "Brush" && (
            <>
              <Label>Colour</Label>
              <div className="flex flex-wrap gap-1.5">
                {BRUSH_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => p.setBrush({ ...p.brush, color: c })}
                    className={cn(
                      "w-6 h-6 rounded border-2 transition-transform hover:scale-110",
                      p.brush.color === c ? "border-accent shadow-[0_0_10px_rgba(0,153,255,0.55)]" : "border-line"
                    )}
                    style={{ background: c }}
                  />
                ))}
                <label
                  className="w-6 h-6 rounded border-2 border-line grid place-items-center cursor-pointer overflow-hidden"
                  title="Custom colour"
                  style={{ background: "conic-gradient(#ff3b30,#f6d365,#34c759,#0084ff,#c026d3,#ff3b30)" }}
                >
                  <input
                    type="color"
                    value={p.brush.color}
                    onChange={(e) => p.setBrush({ ...p.brush, color: e.target.value })}
                    className="opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <button disabled={p.strokeCount === 0} className={chip} onClick={p.onUndoStroke}>
              <Undo2 size={12} /> Undo stroke
            </button>
            <button disabled={p.strokeCount === 0} className={chip} onClick={p.onClearStrokes}>
              <RefreshCcw size={12} /> Clear all
            </button>
          </div>
          <span className="text-[10px] text-faint">
            {p.strokeCount} stroke{p.strokeCount === 1 ? "" : "s"} pending
          </span>
        </div>
      )}

      {/* ------------------------------ actions ------------------------------ */}
      <div className="flex items-center gap-1.5 pt-2 border-t border-linedark">
        {!isFlip && !isSelect && (
          <button
            disabled={
              p.busy ||
              (isCrop && p.rect.w > 0.995 && p.rect.h > 0.995) ||
              (isRotate && p.angle === 0) ||
              (isResize && !resizeChanged) ||
              (isPaint && p.strokeCount === 0)
            }
            onClick={() => {
              if (isCrop) p.onAction({ type: "crop", rect: p.rect });
              if (isRotate) p.onAction({ type: "rotate", degrees: p.angle });
              if (isResize) p.onAction({ type: "resize", width: p.rw, height: p.rh });
              if (isPaint) p.onCommitPaint();
            }}
            className="flex-1 h-8 btn-accent text-[11.5px] font-semibold text-white flex items-center justify-center gap-1.5 hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none"
          >
            <Check size={14} /> Apply {p.tool}
          </button>
        )}
        <button
          disabled={p.busy}
          onClick={() => p.onAction({ type: "reset" })}
          className={cn(
            "h-8 px-2.5 clay clay-sm !bg-red-500/15 border border-red-400/25 text-[11.5px] font-medium text-red-200 hover:text-accent hover:border-red-300/45 hover:bg-red-500/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none",
            (isFlip || isSelect) && "flex-1"
          )}
        >
          <RefreshCcw size={12} /> Reset image
        </button>
      </div>
    </div>
  );
}
