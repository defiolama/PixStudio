import { useCallback, useEffect, useRef, useState } from "react";
import { X, Plus, FolderOpen, MoreHorizontal, Eye, LoaderCircle } from "lucide-react";
import { BasicEditAction, CropRect, Layer, PhotoItem, thumbOf } from "../data";
import type { BrushState } from "./ToolPane";
import CropOverlay from "./CropOverlay";
import { cn } from "../utils/cn";

interface CanvasAreaProps {
  photo: PhotoItem;
  photos: PhotoItem[];
  filterCss: string;
  zoom: number;
  onZoom: (z: number) => void;
  panMode: boolean;
  showGrid: boolean;
  processing: string | null;
  exporting: boolean;
  activeTool: string;
  extraFilter: string;
  marquee: boolean;
  overlay?: React.ReactNode;
  layers: Layer[];
  selectedLayerId: string | null;
  onNudgeLayer: (id: string, dx: number, dy: number) => void;
  rect: CropRect;
  setRect: (r: CropRect) => void;
  ratioK: number | null;
  angle: number;
  previewScale: number;
  brush: BrushState;
  strokeCount: number;
  onStrokeCount: (n: number) => void;
  paintApi: React.MutableRefObject<{
    commit: () => void;
    undo: () => void;
    clear: () => void;
  } | null>;
  onSelectPhoto: (id: string) => void;
  onUpload: (file: File) => void;
  onImageLoaded: (w: number, h: number) => void;
  onBasicEdit: (action: BasicEditAction) => void;
  onNotify: (msg: string, detail?: string) => void;
}

export default function CanvasArea({
  photo,
  photos,
  filterCss,
  zoom,
  onZoom,
  panMode,
  showGrid,
  processing,
  exporting,
  activeTool,
  extraFilter,
  marquee,
  overlay,
  layers,
  selectedLayerId,
  onNudgeLayer,
  rect,
  setRect,
  ratioK,
  angle,
  previewScale,
  brush,
  strokeCount,
  onStrokeCount,
  paintApi,
  onSelectPhoto,
  onUpload,
  onImageLoaded,
  onBasicEdit,
  onNotify,
}: CanvasAreaProps) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [comparing, setComparing] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);



  const busy = !!processing || exporting;
  const isCrop = activeTool === "Crop";
  const isSelect = activeTool === "Select";
  const isRotate = activeTool === "Rotate";
  const isResize = activeTool === "Resize";
  const isBrush = activeTool === "Brush";
  const isEraser = activeTool === "Eraser";
  const isPaint = isBrush || isEraser;
  const layered = layers.length > 0;
  const selLayer = layers.find((l) => l.id === selectedLayerId) ?? null;
  const canDragLayer = layered && !!selLayer && !selLayer.locked && !busy;
  const showFrame = (isCrop || isSelect || marquee) && !busy && !layered;
  const composedFilter = comparing ? "none" : `${filterCss} ${extraFilter}`.trim();

  /* ------------------------------ paint canvas ------------------------------ */
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const snapshots = useRef<ImageData[]>([]);
  const painting = useRef(false);
  const [ready, setReady] = useState(false);

  const drawBase = useCallback(() => {
    const cv = canvasRef.current;
    const img = baseImgRef.current;
    if (!cv || !img) return;
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(img, 0, 0);
  }, []);

  // load a pristine copy of the source for the paint surface
  useEffect(() => {
    if (!isPaint) {
      setReady(false);
      snapshots.current = [];
      onStrokeCount(0);
      return;
    }
    const img = new Image();
    if (!photo.src.startsWith("blob:")) img.crossOrigin = "anonymous";
    img.onload = () => {
      baseImgRef.current = img;
      snapshots.current = [];
      onStrokeCount(0);
      setReady(true);
      requestAnimationFrame(drawBase);
    };
    img.src = photo.src;
  }, [isPaint, photo.src, drawBase, onStrokeCount]);

  const toCanvasPoint = (e: React.PointerEvent) => {
    const cv = canvasRef.current!;
    const box = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) / box.width) * cv.width,
      y: ((e.clientY - box.top) / box.height) * cv.height,
    };
  };

  const strokeStart = (e: React.PointerEvent) => {
    if (!isPaint || busy || !ready) return;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);

    // snapshot for per-stroke undo (cap memory at 12 steps)
    try {
      snapshots.current.push(ctx.getImageData(0, 0, cv.width, cv.height));
      if (snapshots.current.length > 12) snapshots.current.shift();
    } catch {
      /* tainted canvas — undo unavailable */
    }
    onStrokeCount(snapshots.current.length);

    painting.current = true;
    const pt = toCanvasPoint(e);
    ctx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
    ctx.globalAlpha = brush.opacity / 100;
    ctx.strokeStyle = brush.color;
    ctx.fillStyle = brush.color;
    ctx.lineWidth = brush.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.01, pt.y);
    ctx.stroke();
  };

  const strokeMove = (e: React.PointerEvent) => {
    if (!painting.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = toCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const strokeEnd = () => {
    if (!painting.current) return;
    painting.current = false;
    const ctx = canvasRef.current?.getContext("2d");
    ctx?.closePath();
    if (ctx) ctx.globalAlpha = 1;
  };

  // expose paint actions to the right-panel tool pane
  useEffect(() => {
    paintApi.current = {
      commit: () => {
        const cv = canvasRef.current;
        if (!cv) return;
        try {
          const url = cv.toDataURL("image/png");
          onBasicEdit({ type: "paint", dataUrl: url, width: cv.width, height: cv.height });
        } catch {
          onNotify("Paint blocked", "This image source cannot be rasterised.");
        }
      },
      undo: () => {
        const cv = canvasRef.current;
        const ctx = cv?.getContext("2d");
        const snap = snapshots.current.pop();
        if (cv && ctx && snap) ctx.putImageData(snap, 0, 0);
        onStrokeCount(snapshots.current.length);
      },
      clear: () => {
        snapshots.current = [];
        onStrokeCount(0);
        drawBase();
      },
    };
  }, [paintApi, onBasicEdit, onNotify, onStrokeCount, drawBase]);

  /* --------------------------------- panning -------------------------------- */
  useEffect(() => setPan({ x: 0, y: 0 }), [photo.id]);
  useEffect(() => {
    if (zoom <= 100) setPan({ x: 0, y: 0 });
  }, [zoom]);

  const canPan = (panMode || zoom > 100) && !showFrame && !isPaint && !canDragLayer;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canPan || busy) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    setPan({
      x: Math.max(-900, Math.min(900, d.px + (e.clientX - d.sx))),
      y: Math.max(-600, Math.min(600, d.py + (e.clientY - d.sy))),
    });
  };
  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    onZoom(Math.max(50, Math.min(200, zoom + (e.deltaY < 0 ? 10 : -10))));
  };

  const stageTransform = `translate(${pan.x}px, ${pan.y}px) scale(${(zoom / 100) * (isResize ? previewScale : 1)}) rotate(${isRotate ? angle : 0}deg)`;

  /* ---------------------------- layer drag-to-move --------------------------- */
  const stageRef = useRef<HTMLDivElement>(null);
  const naturalRef = useRef({ w: photo.width, h: photo.height });
  const layerDrag = useRef<{ sx: number; sy: number; ox: number; oy: number; scale: number } | null>(null);
  const [movingLayer, setMovingLayer] = useState(false);

  const layerDown = (e: React.PointerEvent) => {
    if (!canDragLayer || !selLayer) return;
    const stage = stageRef.current;
    const img = stage?.querySelector("img");
    if (!stage || !img) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    // map client pixels -> image pixels
    const scale = img.clientWidth ? (img as HTMLImageElement).naturalWidth / img.clientWidth : 1;
    layerDrag.current = { sx: e.clientX, sy: e.clientY, ox: selLayer.x, oy: selLayer.y, scale };
    setMovingLayer(true);
  };

  const layerMove = (e: React.PointerEvent) => {
    const d = layerDrag.current;
    if (!d || !selLayer) return;
    const k = (d.scale * 100) / zoom;
    onNudgeLayer(selLayer.id, d.ox + (e.clientX - d.sx) * k, d.oy + (e.clientY - d.sy) * k);
  };

  const layerUp = () => {
    layerDrag.current = null;
    setMovingLayer(false);
  };

  return (
    <main className="flex-1 bg-transparent flex flex-col relative overflow-hidden enter e-zoom" style={{ ["--d" as never]: "120ms" }}>
      {/* ---------- file tab bar ---------- */}
      <div className="h-[30px] glass-panel flex items-center px-2 gap-1.5 shrink-0">
        <div className="glass border border-line border-b-0 h-[24px] px-2.5 rounded-t-md flex items-center gap-1.5 text-[11px] text-ink-strong mt-[6px]">
          <span className="w-[7px] h-[7px] bg-[#ff5252] rounded-full" title="Unsaved changes" />
          <span className="max-w-[130px] truncate">{photo.name}</span>
          <X
            size={12}
            className="text-faint hover:text-accent cursor-pointer ml-1 transition-colors"
            onClick={() => onNotify("Tab pinned", "This document is pinned in your workspace.")}
          />
        </div>
        <button className="text-faint hover:text-accent p-1 transition-colors" title="Open image" onClick={() => fileRef.current?.click()}>
          <Plus size={14} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            e.target.value = "";
          }}
        />
      </div>

      {/* ---------- viewport ---------- */}
      <div
        className={cn(
          "flex-1 flex items-center justify-center relative p-3 overflow-hidden touch-none",
          canPan ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
        )}
        style={{ background: "var(--canvas-wash)" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onWheel={onWheel}
      >
        {/* active tool chip */}
        {activeTool && (isCrop || isSelect || isRotate || isResize || isPaint) && (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2 py-1 rounded-md glass border border-line text-[11px] font-medium text-ink-strong pointer-events-none toast-pop">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            {activeTool} active
            <span className="text-faint">· options in right panel</span>
          </div>
        )}

        {/* ---------- image stage ---------- */}
        <div
          ref={stageRef}
          className="relative max-w-[94%] max-h-[90%] rounded-xl shadow-[0_20px_60px_rgba(91,45,165,0.7),0_0_0_1px_rgba(255,255,255,0.07)] will-change-transform"
          style={{
            transform: stageTransform,
            transition: dragging || movingLayer ? "none" : "transform .2s cubic-bezier(.22,1,.36,1)",
          }}
        >
          {isPaint ? (
            <canvas
              ref={canvasRef}
              onPointerDown={strokeStart}
              onPointerMove={strokeMove}
              onPointerUp={strokeEnd}
              onPointerLeave={strokeEnd}
              className="max-w-full max-h-[60vh] block rounded-md select-none checker touch-none"
              style={{ filter: composedFilter, cursor: "crosshair" }}
            />
          ) : (
            <img
              key={photo.id + photo.src}
              src={photo.src}
              alt={photo.name}
              draggable={false}
              crossOrigin={photo.src.startsWith("blob:") ? undefined : "anonymous"}
              onLoad={(e) => {
                naturalRef.current = {
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                };
                onImageLoaded(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
              }}
              className="max-w-full max-h-[60vh] object-contain block rounded-md select-none img-swap"
              style={{
                filter: composedFilter,
                transition: "filter .25s ease",
                visibility: layered ? "hidden" : "visible",
              }}
            />
          )}

          {layered && (
            <div
              style={{ isolation: "isolate", filter: composedFilter }}
              className={cn("absolute inset-0 z-[5] rounded-md overflow-hidden", canDragLayer && (movingLayer ? "cursor-grabbing" : "cursor-move"))}
              onPointerDown={layerDown}
              onPointerMove={layerMove}
              onPointerUp={layerUp}
              onPointerCancel={layerUp}
            >
              {layers.map((l) => (
                <img
                  key={l.id}
                  src={l.src}
                  alt={l.name}
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
                  style={{
                    opacity: l.visible ? l.opacity / 100 : 0,
                    mixBlendMode: l.blend as React.CSSProperties["mixBlendMode"],
                    transform: `translate(${(l.x / (naturalRef.current.w || 1)) * 100}%, ${(l.y / (naturalRef.current.h || 1)) * 100}%)`,
                    transition: movingLayer ? "none" : "opacity .2s ease",
                  }}
                />
              ))}
              {selLayer && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded surface border border-accent/50 text-[10px] font-medium text-ink-strong pointer-events-none">
                  {selLayer.name}{selLayer.locked ? " · locked" : ""}
                </span>
              )}
            </div>
          )}

          {overlay}

          {/* crop / selection marquee */}
          {showFrame && <CropOverlay rect={rect} ratioK={isSelect ? null : ratioK} onChange={setRect} />}

          {showGrid && !showFrame && (
            <div className="absolute inset-0 pointer-events-none z-[6] grid-lines rounded-md overflow-hidden">
              <div style={{ left: "33.333%", top: 0, bottom: 0, width: 1 }} />
              <div style={{ left: "66.666%", top: 0, bottom: 0, width: 1 }} />
              <div style={{ top: "33.333%", left: 0, right: 0, height: 1 }} />
              <div style={{ top: "66.666%", left: 0, right: 0, height: 1 }} />
            </div>
          )}

          {comparing && (
            <div className="absolute top-3 left-3 z-[7] px-2.5 py-1 rounded-md surface backdrop-blur border border-line text-[10px] font-semibold tracking-[0.14em] text-ink-strong toast-pop">
              BEFORE
            </div>
          )}

          {isPaint && strokeCount > 0 && (
            <div className="absolute bottom-3 left-3 z-[7] px-2.5 py-1 rounded-md surface backdrop-blur border border-accent/40 text-[10px] font-medium text-ink-strong pointer-events-none">
              {strokeCount} unsaved stroke{strokeCount === 1 ? "" : "s"}
            </div>
          )}

          {processing && (
            <div className="absolute inset-0 z-[10] rounded-md overflow-hidden bg-transparent/45 backdrop-blur-[2px]">
              <div
                className="scanline absolute left-0 right-0 h-[18%]"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(0,153,255,0.12) 35%, rgba(0,153,255,0.55) 50%, rgba(0,153,255,0.12) 65%, transparent 100%)",
                }}
              />
              <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full glass border border-accent/40">
                <LoaderCircle size={12} className="text-accent animate-spin" />
                <span className="text-[11px] font-medium text-ink-strong whitespace-nowrap">{processing}</span>
              </div>
            </div>
          )}

          {exporting && !processing && (
            <div className="absolute inset-0 z-[10] rounded-md bg-transparent/35 backdrop-blur-[1px] flex items-center justify-center">
              <div className="flex items-center gap-2.5 px-4 py-2 rounded-full glass border border-linelight">
                <LoaderCircle size={14} className="text-accent animate-spin" />
                <span className="text-[12px] font-medium">Rendering export…</span>
              </div>
            </div>
          )}
        </div>

        <button
          onPointerDown={() => setComparing(true)}
          onPointerUp={() => setComparing(false)}
          onPointerLeave={() => setComparing(false)}
          title="Hold to view original"
          className={cn(
            "absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 h-7 px-2.5 rounded-full border text-[10px] font-medium transition-all duration-150 select-none",
            comparing
              ? "clay-accent text-white"
              : "clay clay-sm text-dim hover:text-accent"
          )}
        >
          <Eye size={12} />
          {comparing ? "Original" : "Hold to compare"}
        </button>

        <div className="absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 rounded glass border border-line text-[10px] text-faint pointer-events-none">
          Ctrl + Scroll to zoom
        </div>
      </div>

      {/* ---------- filmstrip ---------- */}
      <div className="filmstrip h-[66px] glass-panel border-t border-line flex items-center px-2.5 gap-2 overflow-x-auto shrink-0 enter e-up" style={{ ["--d" as never]: "200ms" }}>
        <button
          onClick={() => fileRef.current?.click()}
          className="w-[54px] h-[46px] clay clay-sm flex flex-col items-center justify-center gap-1 text-dim hover:text-accent transition-all duration-200 shrink-0"
        >
          <FolderOpen size={16} />
          <span className="text-[9px] font-medium">Open</span>
        </button>

        {photos.map((p) => {
          const isActive = p.id === photo.id;
          return (
            <button
              key={p.id + (isActive ? "-a" : "")}
              onClick={() => onSelectPhoto(p.id)}
              className={cn(
                "w-[58px] h-[46px] rounded-lg overflow-hidden relative shrink-0 border-2 transition-all duration-200 group",
                isActive
                  ? "border-[#0099ff] shadow-[0_0_12px_rgba(0,153,255,0.7)] pulse-ring"
                  : "border-transparent hover:opacity-90 hover:-translate-y-0.5"
              )}
              title={p.name}
            >
              <img
                src={p.src.startsWith("blob:") ? p.src : thumbOf(p.src)}
                alt={p.name}
                draggable={false}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-108"
              />
            </button>
          );
        })}

        <button
          onClick={() => onNotify("Library", "Full asset browser is part of the Pro plan.")}
          className="w-[38px] h-[46px] clay clay-sm flex items-center justify-center text-faint hover:text-accent transition-all duration-200 shrink-0"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>
    </main>
  );
}
