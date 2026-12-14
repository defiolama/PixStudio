import { useState, useRef, useEffect } from "react";
import {
  Undo2,
  Redo2,
  ChevronDown,
  Hand,
  Grid2x2,
  Crown,
  Bell,
} from "lucide-react";
import Logo from "./Logo";
import ThemeMenu from "./ThemeMenu";
import UserMenu from "./UserMenu";
import { cn } from "../utils/cn";

interface HeaderProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoom: (z: number) => void;
  panMode: boolean;
  onTogglePan: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onNotify: (msg: string, detail?: string) => void;
  theme: string;
  onTheme: (id: string) => void;
}

const ZOOM_LEVELS = [50, 75, 100, 150, 200];

export default function Header({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoom,
  panMode,
  onTogglePan,
  showGrid,
  onToggleGrid,
  onNotify,
  theme,
  onTheme,
}: HeaderProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const zoomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (zoomRef.current && !zoomRef.current.contains(e.target as Node)) setZoomOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, []);

  const pillBase =
    "h-7 px-2 rounded-[10px] flex items-center justify-center gap-1 text-[11px] transition-all duration-150";

  return (
    <header className="h-[42px] glass glass-sheen border-b border-line flex items-center justify-between px-2.5 z-[100] relative enter e-down shrink-0">
      {/* left: logo */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 group cursor-pointer"
          onClick={() => {
            if (window.location.hash.startsWith("#/app")) {
              history.replaceState(null, "", window.location.pathname);
              window.dispatchEvent(new HashChangeEvent("hashchange"));
            }
          }}
          title="Back to landing"
        >
          <div className="transition-transform duration-500 group-hover:rotate-90">
            <Logo size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-bold tracking-[-0.3px] leading-[1.1]">PixStudio</span>
            <span className="hidden lg:block text-[8.5px] text-faint tracking-[0.2px] leading-none">
              Edit Beautifully · Create Freely
            </span>
          </div>
        </div>

      </div>

      {/* center: canvas controls */}
      <div className="flex items-center gap-1">
        <button
          title="Undo (Z)"
          onClick={onUndo}
          disabled={!canUndo}
          className={cn(
            pillBase,
            "clay clay-sm text-dim hover:text-accent",
            !canUndo && "opacity-35 pointer-events-none"
          )}
        >
          <Undo2 size={13} />
        </button>
        <button
          title="Redo"
          onClick={onRedo}
          disabled={!canRedo}
          className={cn(
            pillBase,
            "clay clay-sm text-dim hover:text-accent",
            !canRedo && "opacity-35 pointer-events-none"
          )}
        >
          <Redo2 size={13} />
        </button>

        {/* zoom menu */}
        <div ref={zoomRef} className="relative">
          <button
            onClick={() => setZoomOpen((o) => !o)}
            className={cn(
              pillBase,
              "min-w-[54px]",
              zoomOpen
                ? "bg-[#182338] border-linelight text-ink-strong"
                : "clay clay-sm text-dim hover:text-accent"
            )}
          >
            <span className="tabular-nums">{zoom}%</span>
            <ChevronDown size={12} className={cn("transition-transform duration-200", zoomOpen && "rotate-180")} />
          </button>
          {zoomOpen && (
            <div className="absolute top-[32px] left-1/2 -translate-x-1/2 w-[92px] glass border border-linelight rounded-xl shadow-[0_12px_32px_rgba(91,45,165,0.55)] py-1 z-50 toast-pop">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z}
                  onClick={() => {
                    onZoom(z);
                    setZoomOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-[12px] transition-colors flex items-center justify-between",
                    zoom === z ? "text-accent font-semibold" : "text-dim hover:text-accent hover:bg-accent/10"
                  )}
                >
                  {z}%
                  {zoom === z && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          title="Pan tool (drag canvas)"
          onClick={onTogglePan}
          className={cn(
            pillBase,
            panMode
              ? "btn-accent border-transparent text-white"
              : "clay clay-sm text-dim hover:text-accent"
          )}
        >
          <Hand size={13} />
        </button>
        <button
          title="Rule-of-thirds grid"
          onClick={onToggleGrid}
          className={cn(
            pillBase,
            showGrid
              ? "btn-accent border-transparent text-white"
              : "clay clay-sm text-dim hover:text-accent"
          )}
        >
          <Grid2x2 size={13} />
        </button>
      </div>

      {/* right: actions */}
      <div className="flex items-center gap-1.5">
        <ThemeMenu theme={theme} onChange={onTheme} />
        <button
          onClick={() => onNotify("PixStudio Pro", "Unlock 4K export, AI retouch & 240 premium presets.")}
          className="h-7 px-2.5 rounded-full flex items-center gap-1 text-[11px] font-semibold text-ink-strong clay clay-sm !rounded-full text-ink-strong transition-all duration-150"
        >
          <Crown size={12} className="text-amber-500" />
          <span className="hidden lg:inline">Upgrade</span> Pro
        </button>
        <button
          onClick={() => onNotify("No new notifications", "You're all caught up.")}
          className="w-7 h-7 rounded-full clay clay-sm flex items-center justify-center text-dim hover:text-accent relative"
        >
          <Bell size={13} />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#ff3b30] rounded-full" />
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
