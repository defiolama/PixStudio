import { useEffect, useRef, useState } from "react";
import { Palette, Check, ChevronDown } from "lucide-react";
import { THEMES } from "../themes";
import { cn } from "../utils/cn";

interface ThemeMenuProps {
  theme: string;
  onChange: (id: string) => void;
}

export default function ThemeMenu({ theme, onChange }: ThemeMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const active = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        title="Change theme"
        className={cn(
          "h-7 px-2 rounded-[10px] flex items-center justify-center gap-1.5 text-[11px] font-medium transition-all duration-150",
          open ? "clay-accent text-white" : "clay clay-sm text-dim hover:text-accent"
        )}
      >
        <Palette size={13} />
        <span className="hidden xl:inline">{active.label}</span>
        <span
          className="w-3 h-3 rounded-full border border-white/60 shadow-sm xl:hidden"
          style={{ background: `linear-gradient(135deg, ${active.swatch[0]}, ${active.swatch[1]})` }}
        />
        <ChevronDown size={11} className={cn("transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute top-[34px] right-0 w-[190px] glass glass-sheen border border-linelight rounded-xl shadow-[0_16px_40px_var(--clay-drop)] p-1 z-[120] toast-pop">
          <span className="block px-2 pt-1 pb-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-faint">
            Theme
          </span>
          {THEMES.map((t) => {
            const on = t.id === theme;
            return (
              <button
                key={t.id}
                onClick={() => {
                  onChange(t.id);
                  setOpen(false);
                }}
                className={cn(
                  "w-full px-2 py-1.5 rounded-lg flex items-center gap-2 text-left transition-all duration-150",
                  on ? "clay-accent text-white" : "text-dim hover:text-accent hover:bg-accent/10"
                )}
              >
                <span
                  className="w-5 h-5 rounded-full border border-white/60 shrink-0 shadow-[0_2px_5px_var(--clay-drop)]"
                  style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 0%, ${t.swatch[1]} 100%)` }}
                />
                <span className="flex-1 min-w-0">
                  <span className={cn("block text-[11px] font-semibold leading-tight", on && "text-white")}>
                    {t.label}
                  </span>
                  <span className={cn("block text-[9px] leading-tight truncate", on ? "text-white/75" : "text-faint")}>
                    {t.desc}
                  </span>
                </span>
                {on && <Check size={12} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
