import { useRef } from "react";
import type { CropRect } from "../data";

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "move";

interface CropOverlayProps {
  rect: CropRect;
  /** Normalized width/height ratio (w/h in 0..1 space). null = freeform. */
  ratioK: number | null;
  onChange: (rect: CropRect) => void;
}

const MIN = 0.06;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const HANDLES: { id: Handle; cls: string; cursor: string }[] = [
  { id: "nw", cls: "left-0 top-0 -translate-x-1/2 -translate-y-1/2", cursor: "nwse-resize" },
  { id: "n", cls: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2", cursor: "ns-resize" },
  { id: "ne", cls: "left-full top-0 -translate-x-1/2 -translate-y-1/2", cursor: "nesw-resize" },
  { id: "e", cls: "left-full top-1/2 -translate-x-1/2 -translate-y-1/2", cursor: "ew-resize" },
  { id: "se", cls: "left-full top-full -translate-x-1/2 -translate-y-1/2", cursor: "nwse-resize" },
  { id: "s", cls: "left-1/2 top-full -translate-x-1/2 -translate-y-1/2", cursor: "ns-resize" },
  { id: "sw", cls: "left-0 top-full -translate-x-1/2 -translate-y-1/2", cursor: "nesw-resize" },
  { id: "w", cls: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2", cursor: "ew-resize" },
];

export default function CropOverlay({ rect, ratioK, onChange }: CropOverlayProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    handle: Handle;
    startX: number;
    startY: number;
    start: CropRect;
    boxW: number;
    boxH: number;
  } | null>(null);

  const begin = (handle: Handle) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const host = hostRef.current;
    if (!host) return;
    const box = host.getBoundingClientRect();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      start: { ...rect },
      boxW: box.width,
      boxH: box.height,
    };
  };

  const move = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    e.preventDefault();

    // client delta -> normalized delta (box rect already includes canvas zoom)
    const dx = (e.clientX - d.startX) / d.boxW;
    const dy = (e.clientY - d.startY) / d.boxH;
    const s = d.start;

    if (d.handle === "move") {
      onChange({
        ...s,
        x: clamp01(Math.min(s.x + dx, 1 - s.w)),
        y: clamp01(Math.min(s.y + dy, 1 - s.h)),
      });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.w;
    let bottom = s.y + s.h;

    if (d.handle.includes("w")) left = clamp01(Math.min(s.x + dx, right - MIN));
    if (d.handle.includes("e")) right = clamp01(Math.max(s.x + s.w + dx, left + MIN));
    if (d.handle.includes("n")) top = clamp01(Math.min(s.y + dy, bottom - MIN));
    if (d.handle.includes("s")) bottom = clamp01(Math.max(s.y + s.h + dy, top + MIN));

    let w = right - left;
    let h = bottom - top;

    // enforce locked aspect by deriving the secondary axis
    if (ratioK) {
      const horizontal = d.handle === "e" || d.handle === "w";
      if (horizontal) {
        h = Math.max(MIN, w / ratioK);
        if (top + h > 1) h = 1 - top;
        w = h * ratioK;
      } else {
        w = Math.max(MIN, h * ratioK);
        if (left + w > 1) w = 1 - left;
        h = w / ratioK;
      }
      if (d.handle.includes("w")) left = right - w;
      if (d.handle.includes("n")) top = bottom - h;
      if (left < 0) left = 0;
      if (top < 0) top = 0;
      if (left + w > 1) w = 1 - left;
      if (top + h > 1) h = 1 - top;
    }

    onChange({ x: left, y: top, w, h });
  };

  const end = (e: React.PointerEvent) => {
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    dragRef.current = null;
  };

  const pct = (v: number) => `${v * 100}%`;

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 z-[9] touch-none"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className="absolute cursor-move"
        style={{
          left: pct(rect.x),
          top: pct(rect.y),
          width: pct(rect.w),
          height: pct(rect.h),
          boxShadow: "0 0 0 9999px rgba(4,8,14,0.62)",
          outline: "1.5px solid rgba(255,255,255,0.95)",
        }}
        onPointerDown={begin("move")}
      >
        {/* thirds guides */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/35" />
          <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/35" />
          <div className="absolute top-1/3 left-0 right-0 h-px bg-white/35" />
          <div className="absolute top-2/3 left-0 right-0 h-px bg-white/35" />
        </div>

        {/* corner brackets */}
        {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"].map(
          (c) => (
            <span key={c} className={`absolute w-5 h-5 border-white pointer-events-none ${c}`} />
          )
        )}

        {/* live size chip */}
        <span className="absolute -top-7 left-0 px-1.5 py-0.5 rounded surface border border-line text-[10px] font-medium text-ink-strong tabular-nums pointer-events-none whitespace-nowrap">
          {Math.round(rect.w * 100)}% × {Math.round(rect.h * 100)}%
        </span>

        {HANDLES.map((h) => (
          <span
            key={h.id}
            onPointerDown={begin(h.id)}
            style={{ cursor: h.cursor }}
            className={`absolute w-3 h-3 rounded-[3px] bg-white border border-black/30 shadow-[0_1px_4px_rgba(91,45,165,0.5)] hover:scale-125 transition-transform ${h.cls}`}
          />
        ))}
      </div>
    </div>
  );
}
