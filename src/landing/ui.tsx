import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

/** Scroll-triggered entrance — reuses the studio's .enter / .e-* choreography. */
export function Reveal({
  children,
  className,
  delay = 0,
  dir = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  dir?: "up" | "down" | "left" | "right" | "zoom";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("enter", `e-${dir}`, className)}
      style={
        {
          "--d": `${delay}ms`,
          animationDelay: `${delay}ms`,
          animationPlayState: on ? "running" : "paused",
          visibility: on ? "visible" : "hidden",
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "clay clay-sm inline-flex items-center gap-1.5 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-accent",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  sub,
  center = true,
  className,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      <Reveal>
        <Eyebrow>{eyebrow}</Eyebrow>
      </Reveal>
      <Reveal delay={90}>
        <h2 className="mt-4 font-serif text-[clamp(1.9rem,4vw,2.9rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-ink-strong">
          {title}
        </h2>
      </Reveal>
      {sub && (
        <Reveal delay={170}>
          <p className="mt-4 text-[15px] leading-relaxed text-dim">{sub}</p>
        </Reveal>
      )}
    </div>
  );
}

/** Small stat / spec chip used in the hero + pricing footers. */
export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="clay-inset flex items-baseline gap-1.5 px-3 py-2">
      <span className="font-serif text-[15px] font-semibold text-ink-strong">{value}</span>
      <span className="text-[10.5px] uppercase tracking-[0.08em] text-faint">{label}</span>
    </div>
  );
}
