import { useRef } from "react";
import { Upload, X, Images, LoaderCircle } from "lucide-react";
import { FONTS, TextSpec } from "../data";
import type { CustomFont } from "../fonts";
import { cn } from "../utils/cn";

export interface BatchItem {
  id: string;
  name: string;
  src: string;
  text: TextSpec;
  /** normalized centre of the text block */
  pos: { x: number; y: number };
  watermark: { value: string; opacity: number };
}

interface BatchWorkspaceProps {
  items: BatchItem[];
  selectedId: string | null;
  customFonts: CustomFont[];
  exporting: boolean;
  progress: { done: number; total: number } | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onUpload: (files: FileList) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  csvCount: number;
}

export function fontStack(id: string, custom: CustomFont[]) {
  return (
    (FONTS.find((f) => f.id === id) ?? custom.find((f) => f.id === id))?.stack ?? "sans-serif"
  );
}

export default function BatchWorkspace({
  items,
  selectedId,
  customFonts,
  exporting,
  progress,
  onSelect,
  onRemove,
  onUpload,
  onMoveText,
  csvCount,
}: BatchWorkspaceProps) {
  const unlimited = csvCount > 0;
  const fileRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{ id: string; w: number; h: number } | null>(null);

  const startDrag = (e: React.PointerEvent, id: string) => {
    const box = (e.currentTarget as HTMLElement).parentElement?.getBoundingClientRect();
    if (!box) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { id, w: box.width, h: box.height };
    onSelect(id);
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onMoveText(
      d.id,
      Math.max(0.02, Math.min(0.98, (e.clientX - box.left) / box.width)),
      Math.max(0.02, Math.min(0.98, (e.clientY - box.top) / box.height))
    );
  };

  const endDrag = () => (drag.current = null);

  return (
    <main className="flex-1 bg-transparent flex flex-col relative overflow-hidden enter e-zoom">
      {/* toolbar */}
      <div className="h-[30px] glass-panel flex items-center px-2.5 gap-2 shrink-0 border-b border-line">
        <Images size={12} className="text-accent" />
        <span className="text-[11px] font-medium text-ink-strong">Batch Mode</span>
        <span className="text-[10px] text-faint">
          {unlimited
            ? `${items.length} images · CSV mode (no limit)`
            : `${items.length}/10 images`}
          {items.length ? " · click a card to edit" : ""}
        </span>
        {progress && (
          <span className="ml-auto flex items-center gap-1.5 text-[10px] text-ink-strong">
            <LoaderCircle size={11} className="text-accent animate-spin" />
            Exporting {progress.done}/{progress.total}
          </span>
        )}
      </div>

      {/* grid */}
      <div
        className="flex-1 overflow-y-auto p-3"
        style={{ background: "var(--canvas-wash)" }}
      >
        {items.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <button
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center gap-2.5 px-8 py-7 rounded-2xl border border-dashed border-linelight glass hover:border-accent/60 transition-all group"
            >
              <span className="w-11 h-11 rounded-2xl btn-accent flex items-center justify-center transition-transform group-hover:scale-110">
                <Upload size={18} />
              </span>
              <span className="text-[12.5px] font-semibold text-ink-strong">Add images</span>
              <span className="text-[10.5px] text-faint max-w-[220px] text-center leading-relaxed">
                Up to 10 images. Add overlay text to each, then export them all at once.
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2.5">
            {items.map((it) => {
              const on = it.id === selectedId;
              return (
                <div
                  key={it.id}
                  onClick={() => onSelect(it.id)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerLeave={endDrag}
                  className={cn(
                    "group relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all duration-150 surface aspect-4/3",
                    on
                      ? "border-accent shadow-[0_0_0_2px_rgba(0,132,255,0.35),0_12px_28px_rgba(91,45,165,0.55)]"
                      : "border-line hover:border-linelight"
                  )}
                  style={{ containerType: "size" }}
                >
                  <img
                    src={it.src}
                    alt={it.name}
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover select-none"
                  />

                  {/* live text overlay */}
                  {it.text.value.trim() && (
                    <div
                      onPointerDown={(e) => startDrag(e, it.id)}
                      className="absolute cursor-move select-none whitespace-pre text-center leading-tight"
                      style={{
                        left: `${it.pos.x * 100}%`,
                        top: `${it.pos.y * 100}%`,
                        transform: "translate(-50%,-50%)",
                        fontFamily: fontStack(it.text.font, customFonts),
                        fontSize: `${it.text.size}cqh`,
                        fontWeight: it.text.weight,
                        fontStyle: it.text.italic ? "italic" : "normal",
                        color: it.text.color,
                        textShadow: it.text.shadow ? "0 2px 10px rgba(91,45,165,0.7)" : undefined,
                      }}
                    >
                      {it.text.value}
                    </div>
                  )}

                  {/* watermark preview */}
                  {it.watermark?.value.trim() && (
                    <div
                      className="absolute right-[4%] bottom-[8%] max-w-[80%] truncate pointer-events-none select-none text-white font-semibold tracking-wide"
                      style={{
                        fontFamily: fontStack(it.text.font, customFonts),
                        fontSize: "5cqh",
                        opacity: it.watermark.opacity / 100,
                        textShadow: "0 1px 4px rgba(0,0,0,.7)",
                      }}
                    >
                      {it.watermark.value}
                    </div>
                  )}

                  {/* filename + remove */}
                  <span className="absolute bottom-0 inset-x-0 px-2 py-1 bg-gradient-to-t from-[#2a1b4d]/75 to-transparent text-[9.5px] text-ink-strong truncate pointer-events-none">
                    {it.name}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(it.id);
                    }}
                    disabled={exporting}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded glass border border-line text-dim hover:text-accent hover:bg-red-500/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X size={11} />
                  </button>
                </div>
              );
            })}

            {!unlimited && items.length < 10 && (
              <button
                onClick={() => fileRef.current?.click()}
                className="aspect-4/3 rounded-xl border-2 border-dashed border-linelight glass text-dim hover:text-accent hover:border-accent/60 transition-all flex flex-col items-center justify-center gap-1.5"
              >
                <Upload size={16} />
                <span className="text-[10.5px] font-medium">Add images</span>
                <span className="text-[9px] text-faint">{10 - items.length} slots left</span>
              </button>
            )}
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onUpload(e.target.files);
          e.target.value = "";
        }}
      />
    </main>
  );
}
