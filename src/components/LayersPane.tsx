import {
  X,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  Layers as LayersIcon,
  Wand2,
  Merge,
} from "lucide-react";
import { BLEND_MODES, Layer } from "../data";
import { cn } from "../utils/cn";

interface LayersPaneProps {
  layers: Layer[];
  selectedId: string | null;
  busy: boolean;
  onSelect: (id: string) => void;
  onPatch: (id: string, patch: Partial<Layer>) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  layerMode: "smart" | "tonal";
  onLayerize: () => void;
  onFlatten: () => void;
  onClose: () => void;
}

export default function LayersPane(p: LayersPaneProps) {
  const selected = p.layers.find((l) => l.id === p.selectedId) ?? null;
  // topmost layer renders last, so show the list reversed like Photoshop
  const ordered = [...p.layers].reverse();

  const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="text-[9.5px] font-medium text-faint uppercase tracking-[0.08em]">{children}</span>
  );

  const iconBtn =
    "w-7 h-7 clay clay-sm text-dim hover:text-accent transition-all duration-150 flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none";

  return (
    <div className="flex flex-col gap-2.5">
      {/* header */}
      <div className="flex items-center justify-between border-b border-linedark pb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-[10px] btn-accent flex items-center justify-center">
            <LayersIcon size={14} />
          </span>
          <span className="flex flex-col">
            <span className="text-[12px] font-semibold text-ink-strong leading-tight">Layers</span>
            <span className="text-[10px] text-faint leading-tight">
              {p.layers.length ? `${p.layers.length} layers` : "Not layerized"}
            </span>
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

      {/* empty state */}
      {p.layers.length === 0 && (
        <div className="flex flex-col items-center text-center gap-3 py-4 px-2.5 rounded-xl border border-dashed border-linelight glass">
          <span className="w-9 h-9 rounded-2xl btn-accent flex items-center justify-center">
            <Wand2 size={18} />
          </span>
          <span className="text-[12px] font-semibold text-ink-strong">Convert to layers</span>
          <span className="text-[10.5px] text-faint leading-relaxed">
            {p.layerMode === "smart"
              ? "AI detects hair, face, body skin, clothes and background as separate editable layers."
              : "Splits the photo into Shadows, Midtones and Highlights — each independently editable."}
          </span>
          <button
            disabled={p.busy}
            onClick={p.onLayerize}
            className="mt-1 h-8 px-3 btn-accent text-[12px] font-semibold text-white flex items-center gap-1.5 hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none"
          >
            <Wand2 size={13} /> {p.layerMode === "smart" ? "Smart layerize" : "Layerize image"}
          </button>
        </div>
      )}

      {/* layer stack */}
      {p.layers.length > 0 && (
        <>
          <div className="flex flex-col gap-1 max-h-[210px] overflow-y-auto pr-0.5">
            {ordered.map((l) => {
              const on = l.id === p.selectedId;
              return (
                <div
                  key={l.id}
                  onClick={() => p.onSelect(l.id)}
                  className={cn(
                    "group flex items-center gap-1.5 p-1 rounded-md border cursor-pointer transition-all duration-150",
                    on
                      ? "clay-accent !rounded-lg"
                      : "glass border-line hover:border-linelight"
                  )}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      p.onPatch(l.id, { visible: !l.visible });
                    }}
                    title={l.visible ? "Hide layer" : "Show layer"}
                    className={cn(
                      "w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors",
                      l.visible ? (on ? "text-white" : "text-accent") : (on ? "text-white/50" : "text-faint/60")
                    )}
                  >
                    {l.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>

                  <span className="w-7 h-7 rounded border border-line overflow-hidden shrink-0 checker">
                    <img src={l.src} alt={l.name} draggable={false} className="w-full h-full object-cover" />
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className={cn("block text-[10.5px] font-medium truncate", on ? "text-white" : "text-dim")}>
                      {l.name}
                    </span>
                    {/* meta */}
                    <span className={cn("block text-[9.5px] capitalize", on ? "text-white/75" : "text-faint")}>
                      {l.blend} · {l.opacity}%
                    </span>
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      p.onPatch(l.id, { locked: !l.locked });
                    }}
                    title={l.locked ? "Unlock" : "Lock"}
                    className={cn(
                      "w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors",
                      l.locked ? (on ? "text-amber-200" : "text-amber-500") : (on ? "text-white/60 opacity-0 group-hover:opacity-100" : "text-faint/50 opacity-0 group-hover:opacity-100 hover:text-accent")
                    )}
                  >
                    {l.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* selected layer properties */}
          {selected && (
            <div className="flex flex-col gap-2.5 pt-1">
              <Label>Layer name</Label>
              <input
                value={selected.name}
                onChange={(e) => p.onPatch(selected.id, { name: e.target.value })}
                className="w-full h-7 clay-inset text-ink-strong text-[11px] px-2.5 outline-none focus:border-accent"
              />

              <Label>Blend mode</Label>
              <select
                value={selected.blend}
                onChange={(e) => p.onPatch(selected.id, { blend: e.target.value })}
                className="w-full h-7 clay-inset text-ink-strong text-[11px] px-2 outline-none focus:border-accent capitalize cursor-pointer"
              >
                {BLEND_MODES.map((b) => (
                  <option key={b} value={b} className="surface capitalize">
                    {b}
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between">
                <Label>Opacity</Label>
                <span className="text-[11px] text-ink-strong tabular-nums">{selected.opacity}%</span>
              </div>
              <input
                type="range"
                className="slider"
                min={0}
                max={100}
                value={selected.opacity}
                onChange={(e) => p.onPatch(selected.id, { opacity: parseInt(e.target.value, 10) })}
                style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
              />

              <div className="flex items-center gap-1.5 pt-0.5">
                <button className={iconBtn} title="Bring forward" onClick={() => p.onMove(selected.id, 1)}>
                  <ChevronUp size={14} />
                </button>
                <button className={iconBtn} title="Send backward" onClick={() => p.onMove(selected.id, -1)}>
                  <ChevronDown size={14} />
                </button>
                <button className={iconBtn} title="Duplicate layer" onClick={() => p.onDuplicate(selected.id)}>
                  <Copy size={13} />
                </button>
                <button
                  className="w-7 h-7 clay clay-sm !bg-red-500/15 border border-red-400/25 text-red-200 hover:text-accent hover:border-red-300/45 hover:bg-red-500/20 transition-all flex items-center justify-center ml-auto"
                  title="Delete layer"
                  onClick={() => p.onDelete(selected.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <p className="text-[10px] text-faint leading-relaxed">
                {selected.locked ? "Layer is locked." : "Drag on the canvas to reposition this layer."}
                {(selected.x !== 0 || selected.y !== 0) && (
                  <span className="text-dim tabular-nums">
                    {" "}
                    Offset {Math.round(selected.x)}, {Math.round(selected.y)}px
                  </span>
                )}
              </p>
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-2 border-t border-linedark">
            <button
              disabled={p.busy}
              onClick={p.onFlatten}
              className="flex-1 h-8 btn-accent text-[11.5px] font-semibold text-white flex items-center justify-center gap-1.5 hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none"
            >
              <Merge size={14} /> Flatten image
            </button>
            <button
              disabled={p.busy}
              onClick={p.onLayerize}
              className={iconBtn}
              title="Re-layerize from current image"
            >
              <Wand2 size={13} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
