import type { ReactElement } from "react";
import {
  Crop,
  Expand,
  RotateCw,
  FlipHorizontal2,
  BoxSelect,
  Brush,
  Eraser,
  Wand2,
  Merge,
  ScanFace,
  Contrast,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SUBJECT_TYPES, type SubjectType } from "../segment";
import { cn } from "../utils/cn";

interface ToolsPanelProps {
  activeTool: string;
  onSelect: (tool: string) => void;
  layersMode: boolean;
  layerCount: number;
  busy: boolean;
  layerMode: "smart" | "tonal";
  setLayerMode: (m: "smart" | "tonal") => void;
  subject: SubjectType;
  setSubject: (s: SubjectType) => void;
  prompt: string;
  setPrompt: (v: string) => void;
  onLayerize: () => void;
  onFlatten: () => void;
}

const TriCircle = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <circle cx="9" cy="9" r="6" stroke="#ff3b30" strokeWidth="2" />
    <circle cx="15" cy="9" r="6" stroke="#34c759" strokeWidth="2" />
    <circle cx="12" cy="15" r="6" stroke="#007aff" strokeWidth="2" />
  </svg>
);

interface ToolDef {
  id: string;
  icon: LucideIcon | (() => ReactElement);
}

const SECTIONS: { title: string; tools: ToolDef[] }[] = [
  {
    title: "Basic Tools",
    tools: [
      { id: "Crop", icon: Crop },
      { id: "Resize", icon: Expand },
      { id: "Rotate", icon: RotateCw },
      { id: "Flip", icon: FlipHorizontal2 },
    ],
  },
  {
    title: "Select & Modify",
    tools: [
      { id: "Select", icon: BoxSelect },
      { id: "Brush", icon: Brush },
      { id: "Eraser", icon: Eraser },
    ],
  },
  {
    title: "Creative Tools",
    tools: [{ id: "Filters", icon: TriCircle }],
  },
];

export default function ToolsPanel({
  activeTool,
  onSelect,
  layersMode,
  layerCount,
  busy,
  layerMode,
  setLayerMode,
  subject,
  setSubject,
  prompt,
  setPrompt,
  onLayerize,
  onFlatten,
}: ToolsPanelProps) {
  if (layersMode) {
    return (
      <aside className="tools-rail w-[168px] xl:w-[196px] glass-panel border-r border-line flex flex-col py-3 px-2.5 gap-2.5 overflow-y-auto z-10 enter e-left shrink-0">
        <h3 className="text-[11px] font-semibold text-ink-strong tracking-[0.1px] px-0.5">Layer Tools</h3>

        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: "smart", label: "Smart", icon: ScanFace },
              { id: "tonal", label: "Tonal", icon: Contrast },
            ] as const
          ).map(({ id, label, icon: I }) => (
            <button
              key={id}
              onClick={() => setLayerMode(id)}
              className={cn(
                "h-7 rounded-md text-[10.5px] font-medium flex items-center justify-center gap-1 border transition-all duration-150",
                layerMode === id
                  ? "clay-accent text-white"
                  : "clay clay-sm text-dim hover:text-accent"
              )}
            >
              <I size={12} /> {label}
            </button>
          ))}
        </div>

        {layerMode === "smart" && (
          <>
            <span className="text-[10.5px] font-medium text-faint uppercase tracking-[0.08em]">
              Image type
            </span>
            <div className="grid grid-cols-2 gap-1.5 -mt-2">
              {SUBJECT_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSubject(t.id)}
                  title={t.desc}
                  className={cn(
                    "h-[40px] rounded-md border text-[10px] font-medium flex flex-col items-center justify-center gap-0.5 transition-all duration-150",
                    subject === t.id && !prompt.trim()
                      ? "clay-accent text-white"
                      : "clay clay-sm text-dim hover:text-accent"
                  )}
                >
                  {t.label}
                  <span className="text-[8.5px] opacity-70 leading-none px-1 text-center">
                    {t.desc.split(",")[0]}
                  </span>
                </button>
              ))}
            </div>

            <span className="text-[10.5px] font-medium text-faint uppercase tracking-[0.08em] -mb-2">
              Or describe it
            </span>
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !busy && onLayerize()}
              placeholder="cars, road, sky"
              className="w-full h-8 clay-inset text-ink-strong text-[11px] px-2.5 outline-none focus:border-accent placeholder:text-faint/60"
            />
            <span className="text-[9.5px] text-faint leading-relaxed -mt-2">
              Comma-separate each thing you want as its own layer.
            </span>
          </>
        )}

        <button
          disabled={busy}
          onClick={onLayerize}
          className="w-full rounded-2xl btn-accent p-2.5 flex flex-col items-center gap-1.5 text-white hover:brightness-110 transition-all disabled:opacity-40 disabled:pointer-events-none group"
        >
          <Wand2 size={18} className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
          <span className="text-[11.5px] font-semibold">Layerize</span>
          <span className="text-[10px] text-white/75 leading-snug text-center">
            {layerMode !== "smart"
              ? "Split the photo into shadow / mid / highlight bands"
              : prompt.trim()
                ? `Find: ${prompt.trim()}`
                : subject === "person"
                  ? "AI-detect hair, face, skin, clothes & background"
                  : `AI-detect ${SUBJECT_TYPES.find((t) => t.id === subject)?.desc.toLowerCase()}`}
          </span>
        </button>

        <div className="rounded-xl glass border border-line p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-faint">Layers</span>
            <span className="text-[12px] font-semibold text-ink-strong tabular-nums">{layerCount}</span>
          </div>
          <div className="h-px bg-linedark" />
          <span className="text-[10px] text-faint leading-relaxed">
            {layerCount
              ? "Select a layer in the right panel, then drag on the canvas to move it."
              : "Layerize to unlock blending, opacity and per-layer moves."}
          </span>
        </div>

        <button
          disabled={busy || layerCount === 0}
          onClick={onFlatten}
          className="w-full h-8 clay clay-sm text-[12px] text-[12px] font-medium text-dim hover:text-accent hover:border-linelight hover:text-accent transition-all flex items-center justify-center gap-2 disabled:opacity-35 disabled:pointer-events-none"
        >
          <Merge size={14} /> Flatten to image
        </button>

        <div className="rounded-xl glass border border-line p-2.5">
          <span className="text-[10.5px] font-semibold text-ink-strong block mb-1.5">
            {layerMode === "smart" ? "Detected regions" : "Tonal bands"}
          </span>
          {(layerMode === "smart"
            ? (prompt.trim()
                ? prompt.split(",").map((x) => x.trim()).filter(Boolean)
                : subject === "person"
                  ? ["Background", "Clothes", "Body Skin", "Face", "Hair", "Accessories"]
                  : (SUBJECT_TYPES.find((t) => t.id === subject)?.prompts ?? [])
              ).map((n, i) => [
                n.replace(/^(the|a|an)\s+/i, "").replace(/\b\w/g, (c) => c.toUpperCase()),
                ["#0ea5e9", "#ec4899", "#f59e0b", "#7c3aed", "#10b981", "#334155"][i % 6],
              ])
            : [
                ["Shadows", "#1c2536"],
                ["Midtones", "#6b7a91"],
                ["Highlights", "#e8eef7"],
              ]
          ).map(([b, c]) => (
            <div key={b} className="flex items-center gap-2 py-1">
              <span className="w-3 h-3 rounded-sm border border-line" style={{ background: c }} />
              <span className="text-[10.5px] text-dim">{b}</span>
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="tools-rail w-[168px] xl:w-[196px] glass-panel border-r border-line flex flex-col py-3 px-2.5 gap-3.5 overflow-y-auto z-10 enter e-left shrink-0" style={{ ["--d" as never]: "80ms" }}>
      {SECTIONS.map((section, si) => (
        <div key={section.title} className="enter e-left" style={{ ["--d" as never]: `${140 + si * 90}ms` }}>
          <h3 className="text-[11px] font-semibold text-ink-strong mb-1.5 tracking-[0.1px] px-0.5">
            {section.title}
          </h3>
          <div className="grid grid-cols-3 gap-1.5">
            {section.tools.map(({ id, icon: Icon }) => {
              const isActive = activeTool === id;
              return (
                <button
                  key={id}
                  onClick={() => onSelect(id)}
                  className={cn(
                    "tool-card h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-200 group",
                    isActive
                      ? "clay-accent text-white"
                      : "clay clay-sm text-dim hover:text-accent"
                  )}
                >
                  <span className="transition-transform duration-300 group-hover:scale-115 group-hover:-translate-y-0.5">
                    <Icon size={15} strokeWidth={2} />
                  </span>
                  <span className="tool-label text-[9px] font-medium leading-none">{id}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </aside>
  );
}
