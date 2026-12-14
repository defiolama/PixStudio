/* ---------------------------------- types ---------------------------------- */

export interface Filters {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  tint: number;
  vibrance: number;
  sharpness: number;
}

export interface PhotoItem {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  originalSrc?: string;
  originalWidth?: number;
  originalHeight?: number;
}

export interface Preset {
  id: string;
  label: string;
  values: Filters;
  thumbFilter: string;
}

/* ------------------------------ photo library ------------------------------ */

const px = (id: string, path: string, w: number, h: number): PhotoItem => ({
  id,
  name: `${id}.jpg`,
  src: `https://images.pexels.com/photos/${path}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`,
  width: w,
  height: h,
  originalSrc: `https://images.pexels.com/photos/${path}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`,
  originalWidth: w,
  originalHeight: h,
});

/** Crop frame in normalized image space (0..1). */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextSpec {
  value: string;
  font: string;
  color: string;
  size: number;
  weight: number;
  italic: boolean;
  shadow: boolean;
}

export interface ElementSpec {
  shape: string;
  color: string;
  opacity: number;
  filled: boolean;
  stroke: number;
}

export type BasicEditAction =
  | { type: "crop"; rect: CropRect }
  | { type: "rotate"; degrees: number }
  | { type: "flip"; axis: "x" | "y" }
  | { type: "resize"; width: number; height: number }
  | { type: "fill"; rect: CropRect; color: string }
  | { type: "paint"; dataUrl: string; width: number; height: number }
  | { type: "effect"; css: string; label: string }
  | { type: "text"; rect: CropRect; spec: TextSpec }
  | { type: "element"; rect: CropRect; spec: ElementSpec }
  | { type: "reset" };

/** Tools that open a dedicated options pane in the right panel. */
export const PANE_TOOLS = ["Crop", "Resize", "Rotate", "Flip", "Select", "Brush", "Eraser"];

/** Nav workspaces that open their own pane in the right panel. */
export const NAV_PANES = ["Effects", "Text", "Elements", "Layers"];

/* ---------------------------------- layers --------------------------------- */

export interface Layer {
  id: string;
  name: string;
  src: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blend: string;
  x: number;
  y: number;
}

export const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "soft-light",
  "hard-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
];

/** Tonal bands used to decompose a flat image into editable layers. */
export const LAYER_BANDS: { name: string; lo: number; hi: number }[] = [
  { name: "Shadows", lo: 0, hi: 85 },
  { name: "Midtones", lo: 85, hi: 170 },
  { name: "Highlights", lo: 170, hi: 256 },
];

/* --------------------------------- effects --------------------------------- */

export interface EffectDef {
  id: string;
  label: string;
  /** builds a CSS filter string from a 0-100 amount */
  css: (amount: number) => string;
}

export const EFFECTS: EffectDef[] = [
  { id: "none", label: "None", css: () => "none" },
  { id: "blur", label: "Blur", css: (a) => `blur(${(a / 100) * 12}px)` },
  { id: "grayscale", label: "Mono", css: (a) => `grayscale(${a / 100})` },
  { id: "sepia", label: "Sepia", css: (a) => `sepia(${a / 100})` },
  { id: "invert", label: "Invert", css: (a) => `invert(${a / 100})` },
  { id: "vintage", label: "Vintage", css: (a) => `sepia(${(a / 100) * 0.65}) contrast(${1 + (a / 100) * 0.25}) saturate(${1 + (a / 100) * 0.35})` },
  { id: "cool", label: "Cool", css: (a) => `hue-rotate(${(a / 100) * -28}deg) saturate(${1 + (a / 100) * 0.3})` },
  { id: "warm", label: "Warm", css: (a) => `hue-rotate(${(a / 100) * 18}deg) sepia(${(a / 100) * 0.35}) saturate(${1 + (a / 100) * 0.25})` },
  { id: "dramatic", label: "Dramatic", css: (a) => `contrast(${1 + (a / 100) * 0.75}) brightness(${1 - (a / 100) * 0.12}) saturate(${1 + (a / 100) * 0.2})` },
  { id: "fade", label: "Fade", css: (a) => `contrast(${1 - (a / 100) * 0.32}) brightness(${1 + (a / 100) * 0.14}) saturate(${1 - (a / 100) * 0.3})` },
  { id: "bloom", label: "Bloom", css: (a) => `brightness(${1 + (a / 100) * 0.3}) saturate(${1 + (a / 100) * 0.45}) blur(${(a / 100) * 0.6}px)` },
  { id: "noir", label: "Noir", css: (a) => `grayscale(${a / 100}) contrast(${1 + (a / 100) * 0.6}) brightness(${1 - (a / 100) * 0.08})` },
];

/* ---------------------------------- text ----------------------------------- */

export const FONTS: { id: string; label: string; family: string; stack: string }[] = [
  { id: "display", label: "Playfair", family: "Playfair Display", stack: '"Playfair Display", Georgia, serif' },
  { id: "sans", label: "Inter", family: "Inter", stack: '"Inter", system-ui, sans-serif' },
  { id: "script", label: "Dancing", family: "Dancing Script", stack: '"Dancing Script", cursive' },
  { id: "montserrat", label: "Montserrat", family: "Montserrat", stack: '"Montserrat", sans-serif' },
  { id: "poppins", label: "Poppins", family: "Poppins", stack: '"Poppins", sans-serif' },
  { id: "oswald", label: "Oswald", family: "Oswald", stack: '"Oswald", sans-serif' },
  { id: "bebas", label: "Bebas Neue", family: "Bebas Neue", stack: '"Bebas Neue", Impact, sans-serif' },
  { id: "anton", label: "Anton", family: "Anton", stack: '"Anton", Impact, sans-serif' },
  { id: "abril", label: "Abril Fatface", family: "Abril Fatface", stack: '"Abril Fatface", Georgia, serif' },
  { id: "cinzel", label: "Cinzel", family: "Cinzel", stack: '"Cinzel", Georgia, serif' },
  { id: "lobster", label: "Lobster", family: "Lobster", stack: '"Lobster", cursive' },
  { id: "pacifico", label: "Pacifico", family: "Pacifico", stack: '"Pacifico", cursive' },
  { id: "caveat", label: "Caveat", family: "Caveat", stack: '"Caveat", cursive' },
  { id: "marker", label: "Marker", family: "Permanent Marker", stack: '"Permanent Marker", cursive' },
  { id: "righteous", label: "Righteous", family: "Righteous", stack: '"Righteous", sans-serif' },
  { id: "mono", label: "Mono", family: "monospace", stack: 'ui-monospace, "SF Mono", Menlo, monospace' },
];

/* -------------------------------- elements --------------------------------- */

export const ELEMENT_SHAPES: { id: string; label: string }[] = [
  { id: "rect", label: "Rectangle" },
  { id: "ellipse", label: "Ellipse" },
  { id: "triangle", label: "Triangle" },
  { id: "line", label: "Line" },
  { id: "arrow", label: "Arrow" },
  { id: "star", label: "Star" },
];

/** Star polygon points inside a unit box, for both preview and export. */
export function starPoints(cx: number, cy: number, rx: number, ry: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const f = i % 2 === 0 ? 1 : 0.42;
    pts.push(`${cx + Math.cos(ang) * rx * f},${cy + Math.sin(ang) * ry * f}`);
  }
  return pts.join(" ");
}

export const BRUSH_COLORS = ["#ffffff", "#080d15", "#ff3b30", "#f6d365", "#34c759", "#0084ff", "#c026d3"];

/** Aspect presets for the crop frame. `null` ratio = freeform. */
export const CROP_RATIOS: { id: string; label: string; ratio: number | null }[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
];

export const thumbOf = (src: string): string =>
  src.split("?")[0] + "?auto=compress&cs=tinysrgb&fit=crop&w=320&h=240";

export const presetThumbOf = (src: string): string =>
  src.split("?")[0] + "?auto=compress&cs=tinysrgb&fit=crop&w=180&h=180";

export const PHOTOS: PhotoItem[] = [
  px("portrait_01", "15626630/pexels-photo-15626630", 1100, 1650),
  px("portrait_02", "29052489/pexels-photo-29052489", 1100, 1650),
  px("alpine_lake", "36103492/pexels-photo-36103492", 1600, 1000),
  px("konigssee", "957013/konigssee-long-exposure-bavaria-view-957013", 1600, 1000),
  px("golden_boy", "30810890/pexels-photo-30810890", 1400, 936),
  px("venice_canal", "18781088/pexels-photo-18781088", 1600, 1066),
  px("leaf_macro", "28245340/pexels-photo-28245340", 1000, 1500),
  px("dusk_shore", "12834121/pexels-photo-12834121", 1600, 1066),
];

export const AVATAR_URL =
  "https://images.pexels.com/photos/29052489/pexels-photo-29052489.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=96&h=96";

/* --------------------------------- filters --------------------------------- */

export const ZERO_FILTERS: Filters = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  sharpness: 0,
};

export const PRESETS: Preset[] = [
  {
    id: "none",
    label: "None",
    values: { ...ZERO_FILTERS },
    thumbFilter: "none",
  },
  {
    id: "cinematic",
    label: "Cinematic",
    values: { brightness: 5, contrast: 25, saturation: -10, temperature: 15, tint: -5, vibrance: 15, sharpness: 12 },
    thumbFilter: "contrast(1.3) sepia(0.2) saturate(1.2)",
  },
  {
    id: "vivid",
    label: "Vivid",
    values: { brightness: 8, contrast: 15, saturation: 35, temperature: 5, tint: 0, vibrance: 25, sharpness: 10 },
    thumbFilter: "saturate(1.8) brightness(1.05)",
  },
  {
    id: "portrait",
    label: "Portrait",
    values: { brightness: 10, contrast: 8, saturation: 12, temperature: 4, tint: 0, vibrance: 10, sharpness: 6 },
    thumbFilter: "contrast(1.1) brightness(1.1) saturate(1.1)",
  },
  {
    id: "moody",
    label: "Moody",
    values: { brightness: -12, contrast: 30, saturation: -20, temperature: -10, tint: 5, vibrance: -10, sharpness: 14 },
    thumbFilter: "contrast(1.4) brightness(0.85) sepia(0.15)",
  },
  {
    id: "bw",
    label: "B&W",
    values: { brightness: 5, contrast: 20, saturation: -100, temperature: 0, tint: 0, vibrance: -50, sharpness: 15 },
    thumbFilter: "grayscale(1) contrast(1.2)",
  },
];

export const DEFAULT_FILTERS: Filters = { ...PRESETS[3].values }; // Portrait

export const cssFilter = (f: Filters): string => {
  const b = 100 + f.brightness;
  const c = 100 + f.contrast;
  const s = Math.max(0, 100 + f.saturation + f.vibrance * 0.5);
  const hue = f.temperature * 0.4 + f.tint * 0.8;
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%) hue-rotate(${hue.toFixed(1)}deg)`;
};

/* ------------------------------ slider config ------------------------------ */

export type TrackKind = "blue" | "saturation" | "temperature" | "tint" | "vibrance";

export interface SliderDef {
  key: keyof Filters;
  label: string;
  min: number;
  max: number;
  track: TrackKind;
}

export const SLIDERS: SliderDef[] = [
  { key: "brightness", label: "Brightness", min: -50, max: 50, track: "blue" },
  { key: "contrast", label: "Contrast", min: -50, max: 50, track: "blue" },
  { key: "saturation", label: "Saturation", min: -50, max: 50, track: "saturation" },
  { key: "temperature", label: "Temperature", min: -50, max: 50, track: "temperature" },
  { key: "tint", label: "Tint", min: -50, max: 50, track: "tint" },
  { key: "vibrance", label: "Vibrance", min: -50, max: 50, track: "vibrance" },
  { key: "sharpness", label: "Sharpness", min: 0, max: 50, track: "blue" },
];

const TRACK_GRADIENTS: Record<Exclude<TrackKind, "blue">, string> = {
  saturation: "linear-gradient(90deg,#3b82f6 0%,#ec4899 50%,#f59e0b 100%)",
  temperature: "linear-gradient(90deg,#06b6d4 0%,#10b981 50%,#f59e0b 100%)",
  tint: "linear-gradient(90deg,#10b981 0%,#ec4899 100%)",
  vibrance: "linear-gradient(90deg,#8b5cf6 0%,#f43f5e 100%)",
};

export function trackBackground(def: SliderDef, value: number): string {
  if (def.track !== "blue") {
    return TRACK_GRADIENTS[def.track];
  }
  const pct = ((value - def.min) / (def.max - def.min)) * 100;
  const anchor = def.min === 0 ? 0 : 50;
  const lo = Math.min(anchor, pct);
  const hi = Math.max(anchor, pct);
  return `linear-gradient(90deg,#18253a 0%,#18253a ${lo}%,#0076e6 ${lo}%,#25a7ff ${hi}%,#18253a ${hi}%,#18253a 100%)`;
}

/* ------------------------------- ai operations ------------------------------ */

export interface AiOp {
  id: string;
  label: string;
  desc: string;
  pro: boolean;
  apply?: Filters;
}

export const AI_OPS: AiOp[] = [
  {
    id: "enhance",
    label: "Auto Enhance",
    desc: "One-tap balanced tone & color",
    pro: false,
    apply: { brightness: 7, contrast: 14, saturation: 14, temperature: 3, tint: 0, vibrance: 18, sharpness: 10 },
  },
  {
    id: "retouch",
    label: "Skin Retouch",
    desc: "Soft studio-grade skin finish",
    pro: true,
    apply: { brightness: 12, contrast: 6, saturation: 8, temperature: 6, tint: 2, vibrance: 8, sharpness: 3 },
  },
  {
    id: "goldenhour",
    label: "Golden Hour",
    desc: "Warm sunset light simulation",
    pro: true,
    apply: { brightness: 6, contrast: 18, saturation: 20, temperature: 26, tint: 6, vibrance: 22, sharpness: 8 },
  },
  {
    id: "upscale",
    label: "Upscale 4K",
    desc: "AI super-resolution export",
    pro: true,
  },
];
