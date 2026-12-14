import { Home, PenLine, Zap, Type, Shapes, Copy, Layers } from "lucide-react";
import { cn } from "../utils/cn";

interface NavSidebarProps {
  active: string;
  onSelect: (id: string) => void;
}

const ITEMS = [
  { id: "Home", icon: Home },
  { id: "Edit", icon: PenLine },
  { id: "Effects", icon: Zap },
  { id: "Text", icon: Type },
  { id: "Elements", icon: Shapes },
  { id: "Layers", icon: Layers },
  { id: "Batch", icon: Copy },
];

export default function NavSidebar({ active, onSelect }: NavSidebarProps) {
  return (
    <nav className="w-[54px] glass-panel border-r border-line flex flex-col items-center justify-between pt-2 pb-2.5 z-20 enter e-left shrink-0">
      <div className="flex flex-col items-center gap-1 w-full">
        {ITEMS.map(({ id, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              title={id}
              className={cn(
                "relative flex flex-col items-center justify-center w-[44px] h-[42px] rounded-xl gap-0.5 transition-all duration-200 group",
                isActive
                  ? "clay-accent text-white"
                  : "text-faint hover:text-accent hover:bg-accent/10 rounded-xl"
              )}
            >
              <Icon
                size={15}
                strokeWidth={2}
                className="transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-px"
              />
              <span className="text-[8.5px] font-medium leading-none">{id}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 w-full">
        <div className="text-center text-faint opacity-80 pointer-events-none select-none">
          <div className="font-serif text-[9px] leading-none">Good</div>
          <div className="font-serif italic text-[8px] leading-none">Photos Better</div>
          <div className="font-script text-[13px] text-dim leading-none">Stories</div>
        </div>

      </div>
    </nav>
  );
}
