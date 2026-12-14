import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  Download,
  Grid3X3,
  Layers,
  Menu,
  Palette,
  Play,
  ScanFace,
  SlidersHorizontal,
  Sparkles,
  Star,
  Type,
  Upload,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import Logo from "../components/Logo";
import ThemeMenu from "../components/ThemeMenu";
import UserMenu from "../components/UserMenu";
import { THEMES, applyTheme, loadTheme } from "../themes";
import { EFFECTS, PHOTOS, PRESETS, trackBackground, type SliderDef } from "../data";
import { cn } from "../utils/cn";
import { Reveal, SectionHead, Stat } from "./ui";
import StudioDemo from "./StudioDemo";
import "./landing.css";

/* ------------------------------------------------------------------ data */

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#lab", label: "Effects Lab" },
  { href: "#themes", label: "Themes" },
  { href: "#gallery", label: "Gallery" },
  { href: "#pricing", label: "Pricing" },
];

const FEATURES = [
  {
    icon: Wand2,
    title: "AI Auto Enhance",
    pro: true,
    desc: "One tap balances tone, colour and vibrance. Pro adds Skin Retouch, Golden Hour and 4K Upscale.",
  },
  {
    icon: ScanFace,
    title: "Smart Select",
    desc: "On-device AI finds people, pets and products — or anything you can describe in a prompt. No upload, ever.",
  },
  {
    icon: Layers,
    title: "Layers & Blend",
    desc: "Tonal and smart layers with 16 blend modes, opacity, locks and one-keyframe nudge.",
  },
  {
    icon: Type,
    title: "Text & Typography",
    desc: "16 studio typefaces from Playfair to Pacifico — or upload your own TTF, OTF or WOFF2.",
  },
  {
    icon: Copy,
    title: "Batch & CSV",
    desc: "Map a spreadsheet to hundreds of photos: names, captions, specs, watermarks — stamped at scale.",
  },
  {
    icon: Palette,
    title: "Five Studio Themes",
    desc: "Amethyst, Ocean, Sunset, Midnight and Forest. The entire studio follows your swatch.",
  },
];

const STEPS = [
  {
    icon: Upload,
    title: "Drop in a photo",
    desc: "Upload or pick a sample. Files never leave your device — every edit happens inside your browser.",
  },
  {
    icon: SlidersHorizontal,
    title: "Shape it",
    desc: "Slide, select, layer, type and batch. AI assists on every surface, with deep undo behind you.",
  },
  {
    icon: Download,
    title: "Export anywhere",
    desc: "JPG, PNG or WEBP at Ultra quality. On Pro, AI upscales to crisp 4K before the save.",
  },
];

const GALLERY: { photo: (typeof PHOTOS)[number]; preset: string; filter: string }[] = [
  { photo: PHOTOS[3], preset: "Cinematic", filter: PRESETS[1].thumbFilter },
  { photo: PHOTOS[4], preset: "Vivid", filter: PRESETS[2].thumbFilter },
  { photo: PHOTOS[0], preset: "Portrait", filter: PRESETS[3].thumbFilter },
  { photo: PHOTOS[7], preset: "Moody", filter: PRESETS[4].thumbFilter },
  { photo: PHOTOS[1], preset: "B&W", filter: PRESETS[5].thumbFilter },
  { photo: PHOTOS[6], preset: "Warm", filter: EFFECTS.find((e) => e.id === "warm")!.css(55) },
];

const FX_NOTES: Record<string, string> = {
  none: "The untouched original — a clean canvas to compare against.",
  blur: "Soft gaussian falloff across the frame. A whisper of focus, not a mistake.",
  grayscale: "Strips the colour channels down to luminance. Timeless and unapologetic.",
  sepia: "Warm 1930s gel over the image — paper tones, dust and all.",
  invert: "Negative. Flip every channel and the shadows start doing the talking.",
  vintage: "Faded sepia with lifted blacks — the film you found in a shoebox.",
  cool: "Pushes the balance toward cyan-blue. Glacier light at noon.",
  warm: "Amber bias with a gentle lift. Golden hour, any hour.",
  dramatic: "Contrast stretched, blacks deepened. The photo becomes a poster.",
  fade: "Lowered contrast, raised shadows. Calm, hazy, a little nostalgic.",
  bloom: "Brightened, saturated, barely softened — light bleeding through petals.",
  noir: "High-contrast monochrome. Rain on the window, cigarette smoke optional.",
};

const VOICES = [
  {
    quote:
      "I replaced three paid plugins with PixStudio. The tonal layers alone sold me — I grade shadows and highlights without exporting anywhere.",
    name: "Aisha Verma",
    role: "Portrait photographer, Bengaluru",
    avatar:
      "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=96&h=96",
  },
  {
    quote:
      "The CSV batch tool stamped 400 product cards in one afternoon. It feels almost illegal how fast it is.",
    name: "Marco Bellini",
    role: "E-commerce designer, Milan",
    avatar:
      "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=96&h=96",
  },
  {
    quote:
      "Five themes, one studio. Client work runs in Midnight, my own stuff in Sunset. And my photos never leave my laptop.",
    name: "Yuki Tanaka",
    role: "Content creator, Tokyo",
    avatar:
      "https://images.pexels.com/photos/29052489/pexels-photo-29052489.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=96&h=96",
  },
];

const WORDMARKS: { text: string; cls: string }[] = [
  { text: "Aperture Journal", cls: "font-serif italic" },
  { text: "FIELD & FRAME", cls: "tracking-[0.28em] font-semibold" },
  { text: "Lumen Co.", cls: "font-serif" },
  { text: "The Daily Crop", cls: "font-script text-[19px]" },
  { text: "STUDIO NORD", cls: "tracking-[0.22em] font-medium" },
  { text: "Grain & Co.", cls: "font-serif italic" },
  { text: "MARQUE", cls: "tracking-[0.32em] font-semibold" },
  { text: "Northlight", cls: "font-serif" },
];

/* ------------------------------------------------------------ components */

function TopBar() {
  return (
    <div className="relative z-[110] glass border-b border-line px-4 py-1.5 flex items-center justify-center gap-2 text-center enter e-down">
      <span className="inline-flex items-center gap-1.5 text-[11px] text-dim">
        <Sparkles size={12} className="text-accent" />
        <span className="font-semibold text-ink-strong">New</span>
        <span className="hidden sm:inline">— PixStudio Pro: 4K Upscale · AI Retouch · Golden Hour</span>
        <span className="sm:hidden">— PixStudio Pro is here</span>
      </span>
      <a
        href="#pricing"
        className="inline-flex items-center gap-0.5 text-[11px] font-bold text-accent hover:text-accent-deep transition-colors"
      >
        See plans <ArrowRight size={11} />
      </a>
    </div>
  );
}

function Nav({ theme, onTheme }: { theme: string; onTheme: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <nav className="sticky top-0 z-[100] glass glass-sheen border-b border-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between h-[58px]">
        {/* brand */}
        <a href="#top" className="flex items-center gap-2.5 group" aria-label="PixStudio home">
          <div className="transition-transform duration-500 group-hover:rotate-90">
            <Logo size={30} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[16px] font-bold tracking-[-0.3px] text-ink-strong">PixStudio</span>
            <span className="hidden sm:block text-[9px] text-faint tracking-[0.18em] mt-0.5">
              Edit Beautifully · Create Freely
            </span>
          </div>
        </a>

        {/* desktop links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-dim hover:text-accent hover:bg-accent/10 transition-all duration-150"
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* actions */}
        <div className="flex items-center gap-2">
          <ThemeMenu theme={theme} onChange={onTheme} />
          <UserMenu />
          <a
            href="#/app"
            className="btn-accent hidden sm:inline-flex h-9 items-center gap-1.5 px-4 text-[12.5px] font-bold"
          >
            Open Studio <ArrowRight size={13} />
          </a>
          <button
            className="md:hidden w-9 h-9 clay clay-sm flex items-center justify-center text-dim"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* mobile menu */}
      {open && (
        <div className="md:hidden glass border-t border-line px-4 py-3 toast-pop">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2.5 rounded-xl clay clay-sm text-[13px] font-medium text-dim text-center"
              >
                {l.label}
              </a>
            ))}
          </div>
          <a
            href="#/app"
            className="btn-accent mt-2 flex h-11 items-center justify-center gap-1.5 text-[13px] font-bold"
          >
            Open Studio <ArrowRight size={14} />
          </a>
        </div>
      )}
    </nav>
  );
}

function Hero() {
  return (
    <header id="top" className="relative overflow-hidden">
      {/* theme-tinted orbs */}
      <div
        className="orb float-slow w-[26rem] h-[26rem] -top-24 -left-24 opacity-[0.30]"
        style={{ background: "var(--accent)" }}
        aria-hidden
      />
      <div
        className="orb float-slower w-[30rem] h-[30rem] top-40 -right-32 opacity-[0.24]"
        style={{ background: "var(--accent-2)" }}
        aria-hidden
      />
      <div
        className="orb w-[22rem] h-[22rem] bottom-[-10rem] left-[35%] opacity-[0.18]"
        style={{ background: "var(--accent)" }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-[1.02fr_1fr] gap-12 lg:gap-14 items-center">
        {/* copy */}
        <div>
          <Reveal dir="up">
            <div className="inline-flex items-center gap-2 clay clay-sm px-3 py-1.5 text-[11px] font-semibold text-dim">
              <span className="w-1.5 h-1.5 rounded-full bg-accent pulse-ring" />
              100% in-browser · your photos never leave the device
            </div>
          </Reveal>

          <Reveal delay={110}>
            <h1 className="mt-5 font-serif font-semibold display text-ink-strong">
              Edit beautifully.
              <br />
              <span className="grad-text">Create freely.</span>
            </h1>
          </Reveal>

          <Reveal delay={210}>
            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-dim">
              PixStudio is a full image studio that lives entirely in your browser — AI enhance,
              smart select, tonal layers, 16 typefaces, batch tools and five hand-crafted themes.
              Drop a photo. Make it sing.
            </p>
          </Reveal>

          <Reveal delay={310}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#/app"
                className="btn-accent inline-flex h-12 items-center gap-2 px-6 text-[14px] font-bold"
              >
                <Upload size={16} /> Start editing — free
              </a>
              <a
                href="#lab"
                className="clay inline-flex h-12 items-center gap-2 px-5 text-[13.5px] font-semibold text-ink-strong"
              >
                <Play size={14} className="text-accent" /> Try the Effects Lab
              </a>
            </div>
          </Reveal>

          <Reveal delay={420}>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Stat value="5" label="studio themes" />
              <Stat value="240+" label="presets" />
              <Stat value="16" label="typefaces" />
              <Stat value="0" label="uploads" />
            </div>
          </Reveal>
        </div>

        {/* live studio mock */}
        <Reveal dir="right" delay={240} className="relative">
          <StudioDemo />
        </Reveal>
      </div>
    </header>
  );
}

function TrustStrip() {
  const row = (key: string) => (
    <div key={key} className="flex items-center gap-14 pr-14 shrink-0">
      {WORDMARKS.map((w) => (
        <span key={w.text} className={cn("text-[15px] whitespace-nowrap text-faint/80", w.cls)}>
          {w.text}
        </span>
      ))}
    </div>
  );
  return (
    <section className="border-y border-line bg-[var(--glass-tint-c)]/40 backdrop-blur-sm py-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-faint">
          Loved by creators at
        </p>
        <div className="marquee mt-3">
          <div className="marquee-track">
            {row("a")}
            {row("b")}
          </div>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="section-pad relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Zap size={11} /> The toolkit
            </>
          }
          title={
            <>
              A full studio, <span className="grad-text">zero install</span>
            </>
          }
          sub="Everything runs on-device with the WebGPU-grade canvas pipeline — fast, private and identical across themes, devices and browsers."
        />
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 110}>
              <div className="glass glass-sheen lift h-full rounded-2xl border border-linelight p-6">
                <div className="flex items-start justify-between">
                  <div className="clay clay-sm w-11 h-11 rounded-xl flex items-center justify-center text-accent">
                    <f.icon size={19} strokeWidth={1.9} />
                  </div>
                  {f.pro && (
                    <span className="inline-flex items-center gap-1 clay-sm px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-amber-500">
                      <Crown size={10} /> Pro
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-serif text-[19px] font-semibold text-ink-strong">{f.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-dim">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Interactive effects playground — real studio effects, live preview. */
function EffectsLab() {
  const photo = PHOTOS[5]; // venice_canal
  const [fx, setFx] = useState("dramatic");
  const [amt, setAmt] = useState(65);
  const [compare, setCompare] = useState(false);
  const def = EFFECTS.find((e) => e.id === fx)!;
  const filter = compare || fx === "none" ? "none" : def.css(amt);

  return (
    <section id="lab" className="section-pad relative">
      <div
        className="orb w-[24rem] h-[24rem] -left-40 top-1/3 opacity-[0.16]"
        style={{ background: "var(--accent-2)" }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Wand2 size={11} /> Effects Lab
            </>
          }
          title={
            <>
              Don't take our word — <span className="grad-text">take a look</span>
            </>
          }
          sub="These are the real studio effects. Pick one, ride the amount, and hold to compare against the untouched original."
        />

        <Reveal delay={150}>
          <div className="mt-12 glass glass-sheen rounded-3xl border border-linelight overflow-hidden grid lg:grid-cols-[1.15fr_1fr]">
            {/* preview */}
            <div className="relative p-5 sm:p-6">
              <div className="relative overflow-hidden rounded-2xl border border-line shadow-[0_18px_50px_var(--clay-drop)]">
                <div className="aspect-[4/3] zoom-img">
                  <img
                    src={`${photo.src.split("?")[0]}?auto=compress&cs=tinysrgb&fit=crop&w=1100&h=825`}
                    alt="Venice canal preview"
                    className="w-full h-full object-cover"
                    style={{ filter }}
                  />
                </div>
                <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white btn-accent border-transparent shadow">
                  {compare ? "Original" : def.label} {fx !== "none" ? `· ${amt}%` : ""}
                </span>
                <button
                  onPointerDown={() => setCompare(true)}
                  onPointerUp={() => setCompare(false)}
                  onPointerLeave={() => setCompare(false)}
                  className="clay absolute bottom-3 left-3 px-3 py-1.5 text-[10.5px] font-bold text-ink-strong select-none touch-none"
                  style={{ borderRadius: 999 }}
                >
                  Hold to compare
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10.5px] text-faint">
                <span className="font-mono truncate">
                  filter: {filter === "none" ? "none" : def.css(amt)}
                </span>
                <span className="hidden sm:inline tabular-nums shrink-0 ml-3">
                  venice_canal · 1600 × 1066
                </span>
              </div>
            </div>

            {/* controls */}
            <div className="border-t lg:border-t-0 lg:border-l border-line p-5 sm:p-6 bg-[var(--inset-bg)]">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                Pick an effect
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {EFFECTS.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => setFx(e.id)}
                    className={cn(
                      "clay clay-sm px-2 py-2 text-[11px] font-semibold text-center",
                      fx === e.id ? "clay-accent text-white" : "text-dim"
                    )}
                  >
                    {e.label}
                  </button>
                ))}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                  <span>Amount</span>
                  <span className="tabular-nums text-accent font-bold">{amt}%</span>
                </div>
                <input
                  type="range"
                  className="slider mt-2"
                  min={0}
                  max={100}
                  step={1}
                  value={amt}
                  disabled={fx === "none"}
                  onChange={(e) => setAmt(Number(e.target.value))}
                  style={{
                    background: trackBackground(
                      { key: "brightness", label: "Amount", min: 0, max: 100, track: "blue" } as SliderDef,
                      amt
                    ),
                  }}
                />
              </div>

              <div className="mt-6 clay-inset p-3.5">
                <p className="text-[11.5px] leading-relaxed text-dim">
                  <span className="font-bold text-ink-strong">{def.label}:</span>{" "}
                  {FX_NOTES[def.id] ?? "One of the studio's twelve core effects."}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** The five studio themes — clicking re-themes the entire page. */
function ThemeWall({ theme, onTheme }: { theme: string; onTheme: (id: string) => void }) {
  return (
    <section id="themes" className="section-pad relative">
      <div
        className="orb w-[26rem] h-[26rem] -right-32 top-10 opacity-[0.16]"
        style={{ background: "var(--accent)" }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Palette size={11} /> Five swatches
            </>
          }
          title={
            <>
              One studio, <span className="grad-text">five moods</span>
            </>
          }
          sub="Every surface, shadow and slider is driven by the same variable contract. Pick a swatch — this whole page is wearing it right now."
        />

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {THEMES.map((t, i) => {
            const on = t.id === theme;
            return (
              <Reveal key={t.id} delay={i * 80}>
                <button
                  onClick={() => onTheme(t.id)}
                  className={cn(
                    "w-full text-left rounded-2xl p-3 transition-all duration-250 group",
                    on ? "clay-accent" : "clay hover:-translate-y-1"
                  )}
                >
                  {/* mini window preview built from the theme's own variables */}
                  <div
                    className="relative h-[74px] rounded-xl overflow-hidden border border-white/40"
                    style={{ background: t.vars["--bg-base"] }}
                  >
                    <div className="absolute inset-0" style={{ background: t.vars["--wash"] }} />
                    <div
                      className="absolute left-2 top-2 h-3.5 w-14 rounded-md"
                      style={{ background: t.vars["--clay-face-a"], opacity: 0.95 }}
                    />
                    <div
                      className="absolute left-2 top-8 h-6 rounded-md flex items-center px-1.5"
                      style={{
                        background: `linear-gradient(145deg, ${t.vars["--accent-2"]}, ${t.vars["--accent-deep"]})`,
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/60"
                        style={{
                          background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})`,
                        }}
                      />
                    </div>
                    <div
                      className="absolute right-2 bottom-2 h-4 w-10 rounded-md"
                      style={{ background: t.vars["--inset-bg"] }}
                    />
                  </div>

                  <div className="mt-3 flex items-center gap-2 px-1">
                    <span
                      className="w-5 h-5 rounded-full border border-white/60 shadow-[0_2px_5px_var(--clay-drop)] shrink-0"
                      style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 0%, ${t.swatch[1]} 100%)` }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[12.5px] font-bold leading-tight", on ? "text-white" : "text-ink-strong")}>
                        {t.label}
                      </p>
                      <p className={cn("text-[10px] leading-tight truncate", on ? "text-white/75" : "text-faint")}>
                        {t.desc}
                      </p>
                    </div>
                    {on && <Check size={13} className={cn("shrink-0", on ? "text-white" : "text-accent")} />}
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="section-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Grid3X3 size={11} /> Three steps
            </>
          }
          title="From raw to ready in minutes"
          sub="No installs, no queue. Sign in once with Google and the moment you drop a photo in, the studio is yours."
        />
        <div className="mt-12 grid md:grid-cols-3 gap-5">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 130}>
              <div className="glass glass-sheen lift relative h-full rounded-2xl border border-linelight p-6">
                <span className="absolute right-5 top-4 font-serif italic text-[34px] leading-none text-accent/25 select-none">
                  0{i + 1}
                </span>
                <div className="clay clay-sm w-11 h-11 rounded-xl flex items-center justify-center text-accent">
                  <s.icon size={19} strokeWidth={1.9} />
                </div>
                <h3 className="mt-4 font-serif text-[19px] font-semibold text-ink-strong">{s.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-dim">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Gallery() {
  return (
    <section id="gallery" className="section-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Sparkles size={11} /> Shot on presets
            </>
          }
          title={
            <>
              Six looks, <span className="grad-text">one tap each</span>
            </>
          }
          sub="Cinematic, Vivid, Portrait, Moody, B&W and a warm evening — the same presets you'll find in the studio's filmstrip."
        />
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-3 gap-4">
          {GALLERY.map((g, i) => (
            <Reveal key={g.photo.id} delay={(i % 3) * 100}>
              <figure className="zoom-img relative overflow-hidden rounded-2xl border border-linelight shadow-[0_14px_36px_var(--clay-drop)] group">
                <img
                  src={`${g.photo.src.split("?")[0]}?auto=compress&cs=tinysrgb&fit=crop&w=760&h=520`}
                  alt={`${g.photo.name} with ${g.preset} preset`}
                  loading="lazy"
                  className="w-full aspect-[10/7] object-cover"
                  style={{ filter: g.filter === "none" ? undefined : g.filter }}
                />
                <figcaption className="absolute left-3 bottom-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold text-white btn-accent border-transparent shadow">
                  <span className="w-2 h-2 rounded-full bg-white/80" />
                  {g.preset}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const FREE = [
    "Full adjustment suite — 7 sliders",
    "12 effects & 6 core presets",
    "Crop, resize, rotate, flip",
    "Tonal layers & 16 blend modes",
    "16 typefaces + text tools",
    "JPG / PNG / WEBP up to 1080p",
  ];
  const PRO = [
    "Everything in Free, forever",
    "AI 4K Upscale export",
    "Skin Retouch + Golden Hour",
    "240 premium presets",
    "CSV batch automation",
    "Custom font uploads",
  ];
  return (
    <section id="pricing" className="section-pad relative">
      <div
        className="orb w-[24rem] h-[24rem] left-1/2 -translate-x-1/2 -top-24 opacity-[0.14]"
        style={{ background: "var(--accent)" }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Crown size={11} /> Pricing
            </>
          }
          title="Start free. Go Pro when you're in flow."
          sub="The core studio is free without limits on edits — Pro simply adds the AI finishing touches."
        />
        <div className="mt-12 grid md:grid-cols-2 gap-5 items-stretch">
          {/* Free */}
          <Reveal delay={80} className="h-full">
            <div className="glass glass-sheen h-full rounded-3xl border border-linelight p-7 flex flex-col">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">Free</p>
              <p className="mt-2 font-serif text-[44px] font-semibold leading-none text-ink-strong">
                $0<span className="text-[15px] text-faint font-sans font-medium"> / forever</span>
              </p>
              <p className="mt-3 text-[13px] text-dim">
                The complete creative toolkit. One Google sign-in, no watermarks, no upload.
              </p>
              <ul className="mt-6 space-y-2.5 flex-1">
                {FREE.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-dim">
                    <span className="clay-sm mt-0.5 w-5 h-5 rounded-md flex items-center justify-center text-accent shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <a href="#/app" className="clay mt-7 h-12 flex items-center justify-center gap-2 text-[13.5px] font-bold text-ink-strong">
                Open the studio <ArrowRight size={14} />
              </a>
            </div>
          </Reveal>

          {/* Pro */}
          <Reveal delay={190} className="h-full">
            <div className="relative clay-accent h-full p-7 flex flex-col overflow-hidden sweep" style={{ borderRadius: 24 }}>
              <span className="absolute right-5 top-5 clay-sm rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-white bg-white/20 border border-white/30">
                Most loved
              </span>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/75">Pro</p>
              <p className="mt-2 font-serif text-[44px] font-semibold leading-none text-white">
                $9<span className="text-[15px] text-white/70 font-sans font-medium"> / month</span>
              </p>
              <p className="mt-3 text-[13px] text-white/80">
                The AI finishing layer — retouch, grade and upscale like it was shot in a studio.
              </p>
              <ul className="mt-6 space-y-2.5 flex-1">
                {PRO.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-white/90">
                    <span className="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center text-white bg-white/20 border border-white/30 shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href="#/app"
                className="mt-7 h-12 flex items-center justify-center gap-2 rounded-[14px] bg-white text-[13.5px] font-bold text-[var(--accent-deep)] hover:brightness-95 transition-all duration-200 shadow-[0_10px_26px_rgba(0,0,0,0.25)]"
              >
                <Crown size={14} className="text-amber-500" /> Upgrade to Pro
              </a>
              <p className="mt-3 text-center text-[10.5px] text-white/60">Billed monthly · cancel anytime</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Voices() {
  return (
    <section className="section-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead
          eyebrow={
            <>
              <Star size={11} /> Kind words
            </>
          }
          title="Creators, in their own words"
        />
        <div className="mt-12 grid md:grid-cols-3 gap-5">
          {VOICES.map((v, i) => (
            <Reveal key={v.name} delay={i * 120}>
              <blockquote className="glass glass-sheen lift h-full rounded-2xl border border-linelight p-6 flex flex-col">
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star key={j} size={13} fill="currentColor" strokeWidth={0} />
                  ))}
                </div>
                <p className="mt-3.5 text-[13.5px] leading-relaxed text-dim flex-1">“{v.quote}”</p>
                <footer className="mt-5 flex items-center gap-3">
                  <img
                    src={v.avatar}
                    alt={v.name}
                    loading="lazy"
                    className="w-10 h-10 rounded-full object-cover border border-line shadow-[0_3px_8px_var(--clay-drop)]"
                  />
                  <div>
                    <p className="text-[13px] font-bold text-ink-strong leading-tight">{v.name}</p>
                    <p className="text-[11px] text-faint">{v.role}</p>
                  </div>
                </footer>
              </blockquote>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBanner() {
  return (
    <section className="section-pad">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal dir="zoom">
          <div
            className="relative overflow-hidden border border-white/30 glass-sheen sweep text-center px-6 py-14 sm:py-18 btn-accent"
            style={{ borderRadius: 28 }}
          >
            <div
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                background:
                  "radial-gradient(38rem 22rem at 15% 0%, rgba(255,255,255,0.5), transparent 60%), radial-gradient(34rem 20rem at 90% 100%, rgba(255,255,255,0.35), transparent 55%)",
              }}
              aria-hidden
            />
            <div className="relative">
              <p className="font-script text-[22px] sm:text-[26px] text-white/85">Good photos,</p>
              <h2 className="mt-1 font-serif font-semibold text-[clamp(2rem,5vw,3.4rem)] leading-[1.06] text-white tracking-[-0.015em]">
                better stories.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[14.5px] leading-relaxed text-white/85">
                Free forever for the core tools. One Google sign-in, no uploads, no waiting —
                open the studio and start making.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <a
                  href="#/app"
                  className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-white px-7 text-[14px] font-bold text-[var(--accent-deep)] shadow-[0_12px_30px_rgba(0,0,0,0.28)] hover:brightness-95 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Play size={15} fill="currentColor" /> Launch PixStudio
                </a>
                <a
                  href="#features"
                  className="inline-flex h-12 items-center gap-2 rounded-[14px] px-6 text-[13.5px] font-bold text-white border border-white/40 bg-white/10 backdrop-blur-md hover:bg-white/20 transition-all duration-200"
                >
                  Explore features
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer({ theme, onTheme }: { theme: string; onTheme: (id: string) => void }) {
  const cols: { title: string; links: { label: string; href: string }[] }[] = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "Effects Lab", href: "#lab" },
        { label: "Themes", href: "#themes" },
        { label: "Pricing", href: "#pricing" },
      ],
    },
    {
      title: "Studio",
      links: [
        { label: "Open the studio", href: "#/app" },
        { label: "Batch & CSV", href: "#/app" },
        { label: "Layers", href: "#/app" },
        { label: "Export", href: "#/app" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "#top" },
        { label: "Privacy", href: "#top" },
        { label: "Terms", href: "#top" },
        { label: "Contact", href: "#top" },
      ],
    },
  ];
  return (
    <footer className="border-t border-line glass-sheen bg-[var(--glass-tint-c)]/50 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <a href="#top" className="flex items-center gap-2.5 group w-fit">
            <div className="transition-transform duration-500 group-hover:rotate-90">
              <Logo size={28} />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-bold tracking-[-0.3px] text-ink-strong">PixStudio</span>
              <span className="hidden sm:block text-[8.5px] text-faint tracking-[0.18em] mt-0.5">
                Edit Beautifully · Create Freely
              </span>
            </div>
          </a>
          <div className="mt-4 text-faint select-none">
            <div className="font-serif text-[12px] leading-tight">Good Photos</div>
            <div className="font-serif italic text-[11px] leading-tight">Better Stories</div>
            <div className="font-script text-[17px] text-dim leading-tight mt-0.5">made locally</div>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">Theme</span>
            <div className="flex gap-1.5">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  title={t.label}
                  onClick={() => onTheme(t.id)}
                  className={cn(
                    "w-5 h-5 rounded-full border transition-transform duration-150 hover:scale-115",
                    t.id === theme ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30" : "border-white/60"
                  )}
                  style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 0%, ${t.swatch[1]} 100%)` }}
                />
              ))}
            </div>
          </div>
        </div>

        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-faint">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-[13px] text-dim hover:text-accent transition-colors">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-faint">
          <span>© 2026 PixStudio — Edit Beautifully · Create Freely</span>
          <span className="flex items-center gap-1.5">
            Made in the browser <span className="text-accent">◆</span> no uploads · free account
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ----------------------------------------------------------------- page */

export default function Landing() {
  const [theme, setTheme] = useState(loadTheme());
  const onTheme = (id: string) => {
    applyTheme(id);
    setTheme(id);
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip font-sans text-ink-strong">
      <TopBar />
      <Nav theme={theme} onTheme={onTheme} />
      <main>
        <Hero />
        <TrustStrip />
        <Features />
        <EffectsLab />
        <ThemeWall theme={theme} onTheme={onTheme} />
        <HowItWorks />
        <Gallery />
        <Pricing />
        <Voices />
        <CtaBanner />
      </main>
      <Footer theme={theme} onTheme={onTheme} />
    </div>
  );
}
