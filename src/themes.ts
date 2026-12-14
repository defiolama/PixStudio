export interface Theme {
  id: string;
  label: string;
  desc: string;
  /** swatch colours for the dropdown preview dot */
  swatch: [string, string];
  dark: boolean;
  vars: Record<string, string>;
}

/** Every theme drives the same variable contract, so components never need to know which theme is active. */
export const THEMES: Theme[] = [
  {
    id: "amethyst",
    label: "Amethyst",
    desc: "Purple glass on white",
    swatch: ["#a855f7", "#f4f1fb"],
    dark: false,
    vars: {
      "--bg-image": "url('/images/bg-abstract.jpg')",
      "--bg-base": "#f4f1fb",
      "--wash":
        "radial-gradient(60rem 40rem at 8% -10%, rgba(168,85,247,0.22), transparent 60%), radial-gradient(52rem 36rem at 96% 6%, rgba(139,92,246,0.20), transparent 62%), linear-gradient(135deg, rgba(255,255,255,0.58) 0%, rgba(243,235,255,0.42) 50%, rgba(255,255,255,0.58) 100%)",
      "--accent": "#7c3aed",
      "--accent-2": "#a855f7",
      "--accent-deep": "#6d28d9",
      "--accent-shadow": "rgba(124,58,237,0.38)",
      "--text-strong": "#2a1b4d",
      "--text-dim": "#5b4b85",
      "--text-faint": "#7b6ba3",
      "--line": "rgba(124,58,237,0.14)",
      "--line-light": "rgba(124,58,237,0.24)",
      "--glass-tint-a": "rgba(255,255,255,0.86)",
      "--glass-tint-b": "rgba(255,255,255,0.68)",
      "--glass-tint-c": "rgba(247,241,255,0.62)",
      "--glass-border": "rgba(255,255,255,0.90)",
      "--clay-face-a": "#ffffff",
      "--clay-face-b": "#f1eafe",
      "--clay-face-hover": "#ebe0ff",
      "--clay-drop": "rgba(91,45,165,0.16)",
      "--clay-light": "rgba(255,255,255,0.95)",
      "--inset-bg": "rgba(246,242,255,0.85)",
      "--canvas-wash":
        "radial-gradient(circle at 50% 40%, rgba(255,255,255,0.42) 0%, rgba(237,228,255,0.30) 100%)",
      "--checker": "#e4d9f7",
      "--scroll": "rgba(124,58,237,0.28)",
    },
  },
  {
    id: "ocean",
    label: "Ocean",
    desc: "Cool cyan & azure",
    swatch: ["#0ea5e9", "#eef7ff"],
    dark: false,
    vars: {
      "--bg-image": "url('/images/bg-abstract.jpg')",
      "--bg-base": "#eef6fd",
      "--wash":
        "radial-gradient(60rem 40rem at 6% -10%, rgba(14,165,233,0.26), transparent 60%), radial-gradient(52rem 36rem at 96% 8%, rgba(45,212,191,0.22), transparent 62%), linear-gradient(135deg, rgba(255,255,255,0.62) 0%, rgba(226,244,255,0.5) 50%, rgba(255,255,255,0.62) 100%)",
      "--accent": "#0284c7",
      "--accent-2": "#0ea5e9",
      "--accent-deep": "#0369a1",
      "--accent-shadow": "rgba(2,132,199,0.38)",
      "--text-strong": "#0c2f45",
      "--text-dim": "#2f5f7d",
      "--text-faint": "#5c8299",
      "--line": "rgba(2,132,199,0.14)",
      "--line-light": "rgba(2,132,199,0.26)",
      "--glass-tint-a": "rgba(255,255,255,0.86)",
      "--glass-tint-b": "rgba(255,255,255,0.68)",
      "--glass-tint-c": "rgba(235,248,255,0.62)",
      "--glass-border": "rgba(255,255,255,0.92)",
      "--clay-face-a": "#ffffff",
      "--clay-face-b": "#e8f4fd",
      "--clay-face-hover": "#dbeefc",
      "--clay-drop": "rgba(3,86,133,0.17)",
      "--clay-light": "rgba(255,255,255,0.95)",
      "--inset-bg": "rgba(238,248,255,0.88)",
      "--canvas-wash":
        "radial-gradient(circle at 50% 40%, rgba(255,255,255,0.44) 0%, rgba(219,240,255,0.32) 100%)",
      "--checker": "#d3e9f8",
      "--scroll": "rgba(2,132,199,0.3)",
    },
  },
  {
    id: "sunset",
    label: "Sunset",
    desc: "Warm coral & amber",
    swatch: ["#f97316", "#fff4ec"],
    dark: false,
    vars: {
      "--bg-image": "url('/images/bg-abstract.jpg')",
      "--bg-base": "#fff3ea",
      "--wash":
        "radial-gradient(60rem 40rem at 6% -10%, rgba(249,115,22,0.24), transparent 60%), radial-gradient(52rem 36rem at 96% 8%, rgba(244,63,94,0.20), transparent 62%), linear-gradient(135deg, rgba(255,255,255,0.62) 0%, rgba(255,238,226,0.48) 50%, rgba(255,255,255,0.62) 100%)",
      "--accent": "#ea580c",
      "--accent-2": "#fb923c",
      "--accent-deep": "#c2410c",
      "--accent-shadow": "rgba(234,88,12,0.36)",
      "--text-strong": "#4a2110",
      "--text-dim": "#7c4426",
      "--text-faint": "#a06c4c",
      "--line": "rgba(234,88,12,0.15)",
      "--line-light": "rgba(234,88,12,0.26)",
      "--glass-tint-a": "rgba(255,255,255,0.87)",
      "--glass-tint-b": "rgba(255,255,255,0.70)",
      "--glass-tint-c": "rgba(255,242,232,0.64)",
      "--glass-border": "rgba(255,255,255,0.92)",
      "--clay-face-a": "#ffffff",
      "--clay-face-b": "#fdeee2",
      "--clay-face-hover": "#fce3d1",
      "--clay-drop": "rgba(150,60,15,0.16)",
      "--clay-light": "rgba(255,255,255,0.95)",
      "--inset-bg": "rgba(255,246,239,0.9)",
      "--canvas-wash":
        "radial-gradient(circle at 50% 40%, rgba(255,255,255,0.45) 0%, rgba(255,232,214,0.32) 100%)",
      "--checker": "#f7ddc9",
      "--scroll": "rgba(234,88,12,0.3)",
    },
  },
];

const STORAGE_KEY = "pixstudio.theme";
export const DEFAULT_THEME = THEMES[0].id;

export function applyTheme(id: string) {
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.dataset.theme = theme.id;
  root.dataset.mode = theme.dark ? "dark" : "light";
  try {
    localStorage.setItem(STORAGE_KEY, theme.id);
  } catch {
    /* storage unavailable — theme still applies for this session */
  }
}

export function loadTheme(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    /* ignore */
  }
  return DEFAULT_THEME;
}