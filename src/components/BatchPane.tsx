import { useRef } from "react";
import {
  X,
  Bold,
  FileUp,
  Italic,
  Sun,
  Download,
  CopyCheck,
  FileSpreadsheet,
  Images,
  LoaderCircle,
  Trash2,
  BadgeCheck,
} from "lucide-react";
import { BRUSH_COLORS, FONTS, TextSpec } from "../data";
import type { CustomFont } from "../fonts";
import type { BatchItem } from "./BatchWorkspace";
import { cn } from "../utils/cn";

interface BatchPaneProps {
  items: BatchItem[];
  selected: BatchItem | null;
  customFonts: CustomFont[];
  exporting: boolean;
  progress: { done: number; total: number } | null;
  onPatchText: (id: string, patch: Partial<TextSpec>) => void;
  onApplyAll: () => void;
  onApplyTextAll: () => void;
  onPatchWatermark: (id: string, value: string, opacity: number) => void;
  onApplyWatermarkAll: () => void;
  onClearAll: () => void;
  onExportAll: () => void;
  onDownloadTemplate: () => void;
  onLoadCsv: (file: File) => void;
  onClearCsv: () => void;
  csvCount: number;
  onClose: () => void;
}

export default function BatchPane(p: BatchPaneProps) {
  const csvRef = useRef<HTMLInputElement>(null);
  const chip =
    "h-[26px] px-2 clay clay-sm text-[10.5px] font-medium text-dim hover:text-accent hover:border-linelight hover:text-accent transition-all duration-150 flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none";
  const chipOn =
    "h-[26px] px-2 clay-accent text-[10.5px] font-semibold text-white flex items-center justify-center gap-1";

  const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="text-[9.5px] font-medium text-faint uppercase tracking-[0.08em]">{children}</span>
  );

  const t = selectedText(p.selected);
  const allFonts = [...FONTS, ...p.customFonts];
  const set = (patch: Partial<TextSpec>) => p.selected && p.onPatchText(p.selected.id, patch);

  return (
    <div className="flex flex-col gap-2.5">
      {/* header */}
      <div className="flex items-center justify-between border-b border-linedark pb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-[10px] btn-accent flex items-center justify-center">
            <Images size={13} />
          </span>
          <span className="flex flex-col">
            <span className="text-[12px] font-semibold text-ink-strong leading-tight">Batch</span>
            <span className="text-[9.5px] text-faint leading-tight">{p.items.length} of 10 images</span>
          </span>
        </div>
        <button
          onClick={p.onClose}
          className="w-6 h-6 clay clay-sm text-faint hover:text-accent flex items-center justify-center transition-colors"
        >
          <X size={12} />
        </button>
      </div>

      {!p.selected ? (
        <p className="text-[10.5px] text-faint leading-relaxed py-2">
          {p.items.length
            ? "Select an image in the grid to add overlay text."
            : "Add images to get started. Text can be styled per image and exported in one go."}
        </p>
      ) : (
        <>
          <div className="rounded-lg glass border border-line px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-[9.5px] text-faint">Editing</span>
            <span className="text-[10.5px] font-semibold text-ink-strong truncate max-w-[150px]">
              {p.selected.name}
            </span>
          </div>

          <Label>Overlay text</Label>
          <textarea
            rows={2}
            value={t.value}
            onChange={(e) => set({ value: e.target.value })}
            placeholder="Type overlay text…"
            className="w-full clay-inset text-ink-strong text-[11px] px-2 py-1.5 outline-none focus:border-accent resize-none leading-snug"
          />

          <Label>Typeface</Label>
          <div className="max-h-[124px] overflow-y-auto clay-inset p-1 flex flex-col gap-0.5">
            {allFonts.map((f) => {
              const on = t.font === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => set({ font: f.id })}
                  className={cn(
                    "w-full px-2 py-1 rounded flex items-center justify-between gap-1.5 transition-all border text-left",
                    on
                      ? "btn-accent border-[#00a2ff] text-white"
                      : "bg-transparent border-transparent text-dim hover:text-accent"
                  )}
                >
                  <span className="text-[13px] leading-none truncate" style={{ fontFamily: f.stack }}>
                    {t.value.trim() ? t.value.split("\n")[0].slice(0, 12) : "Aa Bb Cc"}
                  </span>
                  <span className={cn("text-[9px] shrink-0", on ? "text-white/75" : "text-faint")}>
                    {f.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <Label>Size</Label>
            <span className="text-[10.5px] text-ink-strong tabular-nums">{t.size}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min={3}
            max={30}
            value={t.size}
            onChange={(e) => set({ size: parseInt(e.target.value, 10) })}
            style={{ background: "linear-gradient(90deg,#0076e6,#25a7ff)" }}
          />

          <div className="grid grid-cols-3 gap-1">
            <button className={t.weight >= 700 ? chipOn : chip} onClick={() => set({ weight: t.weight >= 700 ? 400 : 700 })}>
              <Bold size={11} /> Bold
            </button>
            <button className={t.italic ? chipOn : chip} onClick={() => set({ italic: !t.italic })}>
              <Italic size={11} /> Ital
            </button>
            <button className={t.shadow ? chipOn : chip} onClick={() => set({ shadow: !t.shadow })}>
              <Sun size={11} /> Shdw
            </button>
          </div>

          <Label>Colour</Label>
          <div className="flex flex-wrap gap-1">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => set({ color: c })}
                className={cn(
                  "w-6 h-6 rounded border-2 transition-transform hover:scale-110",
                  t.color === c ? "border-accent shadow-[0_0_8px_rgba(0,153,255,0.5)]" : "border-line"
                )}
                style={{ background: c }}
              />
            ))}
            <label
              className="w-6 h-6 rounded border-2 border-line grid place-items-center cursor-pointer overflow-hidden"
              style={{ background: "conic-gradient(#ff3b30,#f6d365,#34c759,#0084ff,#c026d3,#ff3b30)" }}
            >
              <input type="color" value={t.color} onChange={(e) => set({ color: e.target.value })} className="opacity-0 w-full h-full cursor-pointer" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button onClick={p.onApplyTextAll} className={cn(chip, "w-full mt-0.5")} title="Use this exact text on every image">
              <CopyCheck size={11} /> Same text to all
            </button>
            <button onClick={p.onApplyAll} className={cn(chip, "w-full mt-0.5")} title="Copy styling and position, keeping each image's text">
              <CopyCheck size={11} /> Style to all
            </button>
          </div>

          <div className="mt-1 pt-2 border-t border-linedark flex flex-col gap-2">
            <Label>Text watermark</Label>
            <input
              value={p.selected.watermark?.value ?? ""}
              onChange={(e) => p.onPatchWatermark(p.selected!.id, e.target.value, p.selected!.watermark?.opacity ?? 55)}
              placeholder="e.g. © Your brand"
              className="w-full clay-inset text-ink-strong text-[11px] px-2 py-1.5 outline-none focus:border-accent"
            />
            <div className="flex items-center justify-between">
              <Label>Watermark opacity</Label>
              <span className="text-[10.5px] text-ink-strong tabular-nums">{p.selected.watermark?.opacity ?? 55}%</span>
            </div>
            <input
              type="range" min={10} max={100}
              value={p.selected.watermark?.opacity ?? 55}
              onChange={(e) => p.onPatchWatermark(p.selected!.id, p.selected!.watermark?.value ?? "", Number(e.target.value))}
              className="slider"
            />
            <button onClick={p.onApplyWatermarkAll} disabled={!p.selected.watermark?.value.trim()} className={cn(chip, "w-full")}>
              <CopyCheck size={11} /> Watermark all images
            </button>
            <p className="text-[9px] text-faint leading-tight">Watermark is placed in the bottom-right. Leave blank to remove it from this image.</p>
          </div>
        </>
      )}

      {/* csv manifest status */}
      {p.csvCount > 0 && (
        <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border border-emerald-400/25 bg-emerald-500/10">
          <BadgeCheck size={12} className="text-emerald-400 shrink-0" />
          <span className="text-[10px] text-emerald-200 leading-tight flex-1">
            CSV manifest · {p.csvCount} entries · no image limit
          </span>
          <button
            onClick={p.onClearCsv}
            className="text-[9.5px] text-emerald-300/80 hover:text-accent shrink-0 underline underline-offset-2"
          >
            clear
          </button>
        </div>
      )}

      {/* actions */}
      <div className="flex flex-col gap-1.5 pt-2 border-t border-linedark">
        <button
          disabled={p.exporting || p.items.length === 0}
          onClick={p.onExportAll}
          className="w-full h-8 btn-accent text-[11.5px] font-semibold text-white flex items-center justify-center gap-1.5 hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none"
        >
          {p.exporting ? <LoaderCircle size={13} className="animate-spin" /> : <Download size={13} />}
          {p.exporting && p.progress
            ? `Exporting ${p.progress.done}/${p.progress.total}`
            : `Export all (${p.items.length})`}
        </button>
        <div className="flex items-center gap-1.5">
          
          <input
            ref={csvRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) p.onLoadCsv(f);
              e.target.value = "";
            }}
          />
          <button onClick={p.onDownloadTemplate} className={cn(chip, "flex-1")}>
            <FileSpreadsheet size={11} /> Template
          </button>
          <button onClick={() => csvRef.current?.click()} className={cn(chip, "flex-1")}>
            <FileUp size={11} /> Upload CSV
          </button>
          <button
            disabled={p.items.length === 0 || p.exporting}
            onClick={p.onClearAll}
            className="h-[26px] px-2 clay clay-sm !bg-red-500/15 border border-red-400/25 text-[10.5px] font-medium text-red-200 hover:text-accent hover:border-red-300/45 hover:bg-red-500/20 transition-all flex items-center gap-1 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Trash2 size={11} /> Clear
          </button>
        </div>
      </div>
    </div>
  );
}

function selectedText(item: BatchItem | null): TextSpec {
  return (
    item?.text ?? {
      value: "",
      font: "display",
      color: "#ffffff",
      size: 10,
      weight: 700,
      italic: false,
      shadow: true,
    }
  );
}
