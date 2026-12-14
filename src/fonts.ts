import { FONTS } from "./data";

export interface CustomFont {
  id: string;
  label: string;
  family: string;
  stack: string;
  /** base64 data URL of the original font file, kept so we can re-register after reload */
  data: string;
}

const STORAGE_KEY = "pixstudio.customFonts";
const MAX_BYTES = 6 * 1024 * 1024; // 6MB per font
const VALID_EXT = /\.(ttf|otf|woff2?|ttc)$/i;

export const isFontFile = (file: File) =>
  VALID_EXT.test(file.name) || /font/.test(file.type);

/** Strip the extension and tidy the filename into a display name. */
function nameFromFile(fileName: string) {
  return fileName
    .replace(VALID_EXT, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("Could not read the font file"));
    fr.readAsDataURL(file);
  });
}

/** Register a font with the document so both CSS and canvas can use it. */
async function register(family: string, dataUrl: string) {
  const face = new FontFace(family, `url(${dataUrl})`);
  await face.load();
  document.fonts.add(face);
}

export function loadStoredFonts(): CustomFont[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as CustomFont[];
    // re-register asynchronously; the UI can render immediately
    list.forEach((f) => register(f.family, f.data).catch(() => undefined));
    return list;
  } catch {
    return [];
  }
}

function persist(fonts: CustomFont[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fonts));
  } catch {
    /* quota exceeded — fonts still work for this session */
  }
}

/**
 * Validates, registers and stores an uploaded font file.
 * Throws a user-facing message when the file can't be used.
 */
export async function addCustomFont(file: File, existing: CustomFont[]): Promise<CustomFont> {
  if (!isFontFile(file)) throw new Error("Use a .ttf, .otf, .woff or .woff2 file");
  if (file.size > MAX_BYTES) throw new Error("Font must be under 6MB");

  const label = nameFromFile(file.name) || "Custom Font";
  const id = `custom_${label.toLowerCase().replace(/\W+/g, "_")}_${Date.now().toString(36)}`;
  const family = `PS Custom ${label}`;

  const taken =
    existing.some((f) => f.label.toLowerCase() === label.toLowerCase()) ||
    FONTS.some((f) => f.label.toLowerCase() === label.toLowerCase());
  if (taken) throw new Error(`"${label}" is already installed`);

  const data = await readAsDataUrl(file);
  try {
    await register(family, data);
  } catch {
    throw new Error("That file isn't a valid font");
  }

  const font: CustomFont = {
    id,
    label,
    family,
    stack: `"${family}", sans-serif`,
    data,
  };
  persist([...existing, font]);
  return font;
}

export function removeCustomFont(id: string, existing: CustomFont[]): CustomFont[] {
  const next = existing.filter((f) => f.id !== id);
  persist(next);
  return next;
}
