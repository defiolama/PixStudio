import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Sparkles, PanelRightClose, PanelRightOpen } from "lucide-react";
import Header from "./components/Header";
import NavSidebar from "./components/NavSidebar";
import ToolsPanel from "./components/ToolsPanel";
import CanvasArea from "./components/CanvasArea";
import AdjustPanel, { ExportFormat, ExportQuality } from "./components/AdjustPanel";
import ToolPane, { BrushState } from "./components/ToolPane";
import CreativePane from "./components/CreativePane";
import LayersPane from "./components/LayersPane";
import { segmentImage, segmentByText, SUBJECT_TYPES, type SubjectType } from "./segment";
import { applyTheme, loadTheme } from "./themes";
import { addCustomFont, loadStoredFonts, removeCustomFont, type CustomFont } from "./fonts";
import BatchWorkspace, { type BatchItem, fontStack } from "./components/BatchWorkspace";
import BatchPane from "./components/BatchPane";
import CsvDialog from "./components/CsvDialog";
import {
  buildTemplateCsv,
  csvToTextSpec,
  downloadCsv,
  matchFilename,
  parseBatchCsv,
  type CsvRow,
} from "./csv";
import {
  AiOp,
  BasicEditAction,
  CROP_RATIOS,
  CropRect,
  DEFAULT_FILTERS,
  EFFECTS,
  ElementSpec,
  Filters,
  FONTS,
  LAYER_BANDS,
  Layer,
  NAV_PANES,
  PANE_TOOLS,
  PHOTOS,
  PhotoItem,
  Preset,
  TextSpec,
  cssFilter,
  starPoints,
} from "./data";

const FULL_RECT: CropRect = { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };

interface Toast {
  key: number;
  title: string;
  detail?: string;
  ai?: boolean;
}

const MIME: Record<ExportFormat, { type: string; ext: string }> = {
  JPG: { type: "image/jpeg", ext: "jpg" },
  PNG: { type: "image/png", ext: "png" },
  WEBP: { type: "image/webp", ext: "webp" },
};

const QUALITY_VALUE: Record<ExportQuality, number> = {
  High: 0.92,
  Medium: 0.8,
  Ultra: 1,
};

function loadEditableImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("blob:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))), "image/png");
  });
}

/** Split an image into tonal layers whose normal-blend stack rebuilds the original. */
async function buildLayers(src: string): Promise<Layer[]> {
  const img = await loadEditableImage(src);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const base = document.createElement("canvas");
  base.width = w;
  base.height = h;
  const bctx = base.getContext("2d", { willReadFrequently: true });
  if (!bctx) throw new Error("Canvas unavailable");
  bctx.drawImage(img, 0, 0);
  const source = bctx.getImageData(0, 0, w, h);

  const out: Layer[] = [];
  for (const band of LAYER_BANDS) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const cx = c.getContext("2d");
    if (!cx) continue;
    const copy = cx.createImageData(w, h);
    const s = source.data;
    const d = copy.data;
    for (let i = 0; i < s.length; i += 4) {
      const lum = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
      if (lum >= band.lo && lum < band.hi) {
        d[i] = s[i];
        d[i + 1] = s[i + 1];
        d[i + 2] = s[i + 2];
        d[i + 3] = s[i + 3];
      }
    }
    cx.putImageData(copy, 0, 0);
    const blob = await canvasToBlob(c);
    out.push({
      id: `layer_${band.name}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: band.name,
      src: URL.createObjectURL(blob),
      visible: true,
      locked: false,
      opacity: 100,
      blend: "normal",
      x: 0,
      y: 0,
    });
  }
  return out;
}

/** Composite the stack back down to a single image. */
async function flattenLayers(layers: Layer[], w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  for (const l of layers) {
    if (!l.visible || l.opacity === 0) continue;
    const img = await loadEditableImage(l.src);
    ctx.globalAlpha = l.opacity / 100;
    ctx.globalCompositeOperation =
      l.blend === "normal" ? "source-over" : (l.blend as GlobalCompositeOperation);
    ctx.drawImage(img, l.x, l.y);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  const blob = await canvasToBlob(canvas);
  return { url: URL.createObjectURL(blob), width: w, height: h };
}

async function renderBasicEdit(
  src: string,
  action: Exclude<BasicEditAction, { type: "reset" }>,
  customFonts: CustomFont[] = []
) {
  const img = await loadEditableImage(src);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (action.type === "crop") {
    const r = action.rect;
    const sx = Math.round(Math.max(0, Math.min(1, r.x)) * iw);
    const sy = Math.round(Math.max(0, Math.min(1, r.y)) * ih);
    const sw = Math.max(1, Math.min(iw - sx, Math.round(r.w * iw)));
    const sh = Math.max(1, Math.min(ih - sy, Math.round(r.h * ih)));
    canvas.width = sw;
    canvas.height = sh;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  }

  if (action.type === "resize") {
    canvas.width = Math.max(16, Math.round(action.width));
    canvas.height = Math.max(16, Math.round(action.height));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  if (action.type === "rotate") {
    const rad = (action.degrees * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    // expand the canvas to the rotated bounding box so nothing is clipped
    canvas.width = Math.round(iw * cos + ih * sin);
    canvas.height = Math.round(iw * sin + ih * cos);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -iw / 2, -ih / 2);
  }

  if (action.type === "flip") {
    canvas.width = iw;
    canvas.height = ih;
    ctx.translate(iw / 2, ih / 2);
    ctx.scale(action.axis === "x" ? -1 : 1, action.axis === "y" ? -1 : 1);
    ctx.drawImage(img, -iw / 2, -ih / 2);
  }

  if (action.type === "fill") {
    const r = action.rect;
    canvas.width = iw;
    canvas.height = ih;
    ctx.drawImage(img, 0, 0);
    ctx.fillStyle = action.color;
    ctx.fillRect(
      Math.round(r.x * iw),
      Math.round(r.y * ih),
      Math.round(r.w * iw),
      Math.round(r.h * ih)
    );
  }

  if (action.type === "paint") {
    const painted = await loadEditableImage(action.dataUrl);
    canvas.width = action.width;
    canvas.height = action.height;
    ctx.drawImage(painted, 0, 0);
  }

  if (action.type === "effect") {
    canvas.width = iw;
    canvas.height = ih;
    ctx.filter = action.css;
    ctx.drawImage(img, 0, 0);
    ctx.filter = "none";
  }

  if (action.type === "text") {
    const { rect: r, spec } = action;
    canvas.width = iw;
    canvas.height = ih;
    ctx.drawImage(img, 0, 0);

    const def =
      FONTS.find((f) => f.id === spec.font) ?? customFonts.find((f) => f.id === spec.font);
    const stack = def?.stack ?? "sans-serif";
    const px = (spec.size / 100) * ih;
    const font = `${spec.italic ? "italic " : ""}${spec.weight} ${px}px ${stack}`;

    // ensure the webfont is rasterisable before we paint it.
    // custom faces are registered without weight variants, so request them plainly.
    if (def && document.fonts) {
      const isCustom = "data" in def;
      const query = isCustom
        ? `${px}px "${def.family}"`
        : `${spec.italic ? "italic " : ""}${spec.weight} ${px}px "${def.family}"`;
      try {
        await document.fonts.load(query);
        await document.fonts.ready;
      } catch {
        /* fall back to the stack */
      }
    }
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = spec.color;
    if (spec.shadow) {
      ctx.shadowColor = "rgba(91,45,165,0.65)";
      ctx.shadowBlur = px * 0.28;
      ctx.shadowOffsetY = px * 0.06;
    }
    const cx = (r.x + r.w / 2) * iw;
    const cy = (r.y + r.h / 2) * ih;
    const lines = spec.value.split("\n");
    const lh = px * 1.15;
    lines.forEach((line, i) => {
      ctx.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * lh);
    });
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  if (action.type === "element") {
    const { rect: r, spec } = action;
    canvas.width = iw;
    canvas.height = ih;
    ctx.drawImage(img, 0, 0);

    const x = r.x * iw;
    const y = r.y * ih;
    const w = r.w * iw;
    const h = r.h * ih;
    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.globalAlpha = spec.opacity / 100;
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = spec.stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const finish = () => (spec.filled ? ctx.fill() : ctx.stroke());

    if (spec.shape === "rect") {
      const rad = Math.min(w, h) * 0.06;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      finish();
    } else if (spec.shape === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      finish();
    } else if (spec.shape === "triangle") {
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      finish();
    } else if (spec.shape === "line") {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    } else if (spec.shape === "arrow") {
      const head = Math.min(w, h) * 0.28;
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + w - head, y + h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w, y + h / 2);
      ctx.lineTo(x + w - head, y + h / 2 - head * 0.62);
      ctx.lineTo(x + w - head, y + h / 2 + head * 0.62);
      ctx.closePath();
      ctx.fill();
    } else if (spec.shape === "star") {
      const pts = starPoints(cx, cy, w / 2, h / 2)
        .split(" ")
        .map((s) => s.split(",").map(Number));
      ctx.beginPath();
      pts.forEach(([px2, py2], i) => (i ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2)));
      ctx.closePath();
      finish();
    }
    ctx.globalAlpha = 1;
  }

  const blob = await canvasToBlob(canvas);
  return { url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
}

export default function App() {
  /* ------------------------------- core state ------------------------------ */
  const [photos, setPhotos] = useState<PhotoItem[]>(PHOTOS);
  const [currentId, setCurrentId] = useState(PHOTOS[0].id);
  const photo = photos.find((p) => p.id === currentId) ?? photos[0];

  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS });
  const [activePreset, setActivePreset] = useState<string | null>("portrait");

  const [history, setHistory] = useState<Filters[]>([{ ...DEFAULT_FILTERS }]);
  const [histIdx, setHistIdx] = useState(0);

  const [zoom, setZoom] = useState(100);
  const [panMode, setPanMode] = useState(false);
  const [showGrid, setShowGrid] = useState(false);

  const [activeNav, setActiveNav] = useState("Edit");
  const [activeTool, setActiveTool] = useState("");
  const [panelOpen, setPanelOpen] = useState(true);

  /* ----------------------------- tool pane state ---------------------------- */
  const [rect, setRect] = useState<CropRect>(FULL_RECT);
  const [ratioId, setRatioId] = useState("free");
  const [angle, setAngle] = useState(0);
  const [rw, setRw] = useState(0);
  const [rh, setRh] = useState(0);
  const [linked, setLinked] = useState(true);
  const [brush, setBrush] = useState<BrushState>({ size: 28, color: "#ffffff", opacity: 100 });
  const [strokeCount, setStrokeCount] = useState(0);

  /* --------------------------- creative pane state -------------------------- */
  const [effectId, setEffectId] = useState("none");
  const [effectAmount, setEffectAmount] = useState(60);
  const [text, setText] = useState<TextSpec>({
    value: "Your text",
    font: "display",
    color: "#ffffff",
    size: 10,
    weight: 700,
    italic: false,
    shadow: true,
  });
  const [element, setElement] = useState<ElementSpec>({
    shape: "rect",
    color: "#0084ff",
    opacity: 85,
    filled: true,
    stroke: 8,
  });

  const [customFonts, setCustomFonts] = useState<CustomFont[]>(() => loadStoredFonts());

  const [theme, setTheme] = useState<string>(() => loadTheme());
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  /* ------------------------------- layer state ------------------------------ */
  const [layers, setLayers] = useState<Layer[]>([]);
  const [layerMode, setLayerMode] = useState<"smart" | "tonal">("smart");
  const [subject, setSubject] = useState<SubjectType>("person");
  const [prompt, setPrompt] = useState("");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  const paintApi = useRef<{ commit: () => void; undo: () => void; clear: () => void } | null>(null);

  const [dims, setDims] = useState({ w: photo.width, h: photo.height });
  const [processing, setProcessing] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const aiTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((title: string, detail?: string, ai = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ key: Date.now(), title, detail, ai });
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(aiTimer.current);
    };
  }, []);

  /* ------------------------------ filter history ---------------------------- */

  const pushHistory = useCallback(
    (next: Filters) => {
      setHistory((h) => {
        const base = h.slice(0, histIdx + 1);
        return [...base, { ...next }];
      });
      setHistIdx((i) => i + 1);
    },
    [histIdx]
  );

  const handleLive = useCallback((key: keyof Filters, v: number) => {
    setActivePreset(null);
    setFilters((f) => ({ ...f, [key]: v }));
  }, []);

  const handleCommit = useCallback(
    (key: keyof Filters, v: number) => {
      const next = { ...filters, [key]: v };
      setFilters(next);
      setActivePreset(null);
      pushHistory(next);
    },
    [filters, pushHistory]
  );

  const applyPreset = useCallback(
    (p: Preset) => {
      const next = { ...p.values };
      setFilters(next);
      setActivePreset(p.id);
      pushHistory(next);
    },
    [pushHistory]
  );

  const resetAll = useCallback(() => {
    const next = { ...DEFAULT_FILTERS };
    setFilters(next);
    setActivePreset("portrait");
    pushHistory(next);
    notify("Adjustments reset", "Restored the Portrait baseline.");
  }, [pushHistory, notify]);

  const canUndo = histIdx > 0;
  const canRedo = histIdx < history.length - 1;

  const undo = useCallback(() => {
    if (!canUndo) return;
    const idx = histIdx - 1;
    setHistIdx(idx);
    setFilters({ ...history[idx] });
    setActivePreset(null);
  }, [canUndo, histIdx, history]);

  const redo = useCallback(() => {
    if (!canRedo) return;
    const idx = histIdx + 1;
    setHistIdx(idx);
    setFilters({ ...history[idx] });
    setActivePreset(null);
  }, [canRedo, histIdx, history]);

  // keyboard: z / shift+z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key.toLowerCase() === "z" && !e.ctrlKey && !e.metaKey) {
        e.shiftKey ? redo() : undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  /* ------------------------------- library ops ------------------------------ */

  const selectPhoto = useCallback(
    (id: string) => {
      if (id === currentId) return;
      setCurrentId(id);
      const p = photos.find((x) => x.id === id);
      setDims({ w: p?.width ?? 0, h: p?.height ?? 0 });
      setLastExport(null);
    },
    [currentId, photos]
  );

  const upload = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      const item: PhotoItem = {
        id: `upload_${Date.now()}`,
        name: file.name,
        src: url,
        width: 0,
        height: 0,
        originalSrc: url,
        originalWidth: 0,
        originalHeight: 0,
      };
      setPhotos((ps) => [...ps, item]);
      setCurrentId(item.id);
      setLastExport(null);
      notify("Image imported", file.name);
    },
    [notify]
  );

  const applyBasicEdit = useCallback(
    async (action: BasicEditAction) => {
      if (processing || exporting) return;

      if (action.type === "reset") {
        const originalSrc = photo.originalSrc ?? photo.src;
        const originalWidth = photo.originalWidth || photo.width;
        const originalHeight = photo.originalHeight || photo.height;
        setPhotos((ps) =>
          ps.map((p) =>
            p.id === currentId
              ? { ...p, src: originalSrc, width: originalWidth, height: originalHeight }
              : p
          )
        );
        setDims({ w: originalWidth, h: originalHeight });
        setLastExport(null);
        notify("Image reset", "Restored the original pixels.");
        return;
      }

      const label =
        action.type === "crop"
          ? "Crop"
          : action.type === "resize"
            ? `Resize ${action.width} × ${action.height}`
            : action.type === "rotate"
              ? `Rotate ${action.degrees}°`
              : action.type === "fill"
                ? "Fill selection"
                : action.type === "paint"
                  ? "Paint strokes"
                  : action.type === "effect"
                    ? `${action.label} effect`
                    : action.type === "text"
                      ? "Text layer"
                      : action.type === "element"
                        ? "Shape layer"
                        : `Flip ${action.axis === "x" ? "Horizontal" : "Vertical"}`;

      setProcessing(`Applying ${label}...`);
      try {
        const edited = await renderBasicEdit(photo.src, action, customFonts);
        const previous = photo.src;
        setPhotos((ps) =>
          ps.map((p) =>
            p.id === currentId
              ? {
                  ...p,
                  src: edited.url,
                  width: edited.width,
                  height: edited.height,
                  originalSrc: p.originalSrc ?? previous,
                  originalWidth: p.originalWidth || p.width || edited.width,
                  originalHeight: p.originalHeight || p.height || edited.height,
                }
              : p
          )
        );
        setDims({ w: edited.width, h: edited.height });
        setLastExport(null);
        notify(`${label} applied`, `${edited.width} × ${edited.height}px`);
      } catch {
        notify("Edit blocked", "This image source could not be edited in the browser.");
      } finally {
        setProcessing(null);
      }
    },
    [currentId, exporting, notify, photo, processing]
  );

  /* --------------------------------- ai ops --------------------------------- */

  const runAi = useCallback(
    (op: AiOp) => {
      if (processing) return;
      if (!op.apply) {
        notify(op.label, "Queued — full-res AI passes require PixStudio Pro.", true);
        return;
      }
      setProcessing(`Running ${op.label}…`);
      aiTimer.current = window.setTimeout(() => {
        const next = { ...op.apply! };
        setFilters(next);
        setActivePreset(null);
        pushHistory(next);
        setProcessing(null);
        notify(`${op.label} applied`, op.desc, true);
      }, 1600);
    },
    [processing, pushHistory, notify]
  );

  /* ---------------------------------- export -------------------------------- */

  const doExport = useCallback(
    async (format: ExportFormat, quality: ExportQuality) => {
      if (exporting) return;
      setExporting(true);
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = photo.src;
        await img.decode();

        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.filter = cssFilter(filters);
        ctx.drawImage(img, 0, 0);

        const { type, ext } = MIME[format];
        const blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, type, type === "image/png" ? undefined : QUALITY_VALUE[quality])
        );
        if (!blob) throw new Error("Encoding failed");

        const base = photo.name.replace(/\.[^.]+$/, "") || "pixstudio";
        const fileName = `${base}_edited.${ext}`;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);

        const size =
          blob.size > 1e6
            ? (blob.size / 1e6).toFixed(1) + " MB"
            : (blob.size / 1024).toFixed(0) + " KB";
        setLastExport(size);
        notify("Export complete", `${fileName} · ${size}`);
      } catch {
        notify("Export blocked", "This preview image disallows canvas export.");
      } finally {
        setExporting(false);
      }
    },
    [exporting, photo, filters, notify]
  );

  /* ------------------------------ simple menus ------------------------------ */

  const onSelectNav = useCallback(
    (id: string) => {
      setActiveNav(id);
      if (id === "Batch") {
        setActiveTool("");
        setPanelOpen(true);
        return;
      }
      if (NAV_PANES.includes(id)) {
        setActiveTool("");
        setPanelOpen(true);
        return;
      }
      if (id !== "Edit") {
        notify(`${id} workspace`, "This workspace ships with the full release.");
      }
    },
    [notify]
  );

  const onSelectTool = useCallback((tool: string) => {
    setActiveTool((cur) => (cur === tool ? "" : tool));
    if (PANE_TOOLS.includes(tool)) {
      setActiveNav("Edit");
      setPanelOpen(true);
    }
  }, []);

  const layerize = useCallback(async () => {
    if (processing || exporting) return;

    if (layerMode === "tonal") {
      setProcessing("Layerizing image...");
      try {
        const built = await buildLayers(photo.src);
        setLayers(built);
        setSelectedLayerId(built[built.length - 1]?.id ?? null);
        notify("Image layerized", `${built.length} tonal layers created.`);
      } catch {
        notify("Layerize blocked", "This image source could not be read for layering.");
      } finally {
        setProcessing(null);
      }
      return;
    }

    const custom = prompt
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const usePerson = custom.length === 0 && subject === "person";

    setProcessing(usePerson ? "Loading segmentation model..." : "Loading vision model...");
    try {
      const img = await loadEditableImage(photo.src);

      let parts;
      if (usePerson) {
        setProcessing("Detecting people & regions...");
        parts = await segmentImage(img);
      } else {
        const prompts =
          custom.length > 0
            ? custom
            : (SUBJECT_TYPES.find((t) => t.id === subject)?.prompts ?? []);
        setProcessing(`Finding ${prompts.slice(0, 3).join(", ")}...`);
        parts = await segmentByText(img, prompts);
      }

      if (!parts.length) {
        notify("No regions found", "Try different wording or another image type.");
        return;
      }

      const built: Layer[] = parts.map((p, i) => ({
        id: `layer_${p.name}_${Date.now()}_${i}`,
        name: p.name,
        src: p.url,
        visible: true,
        locked: false,
        opacity: 100,
        blend: "normal",
        x: 0,
        y: 0,
      }));
      setLayers(built);
      setSelectedLayerId(built[built.length - 1]?.id ?? null);
      notify(
        "Smart layers ready",
        built.map((b) => b.name).join(" · ")
      );
    } catch {
      notify("Segmentation failed", "Could not run the AI model — try Tonal mode.");
    } finally {
      setProcessing(null);
    }
  }, [photo.src, processing, exporting, notify, layerMode, subject, prompt]);

  const patchLayer = useCallback((id: string, patch: Partial<Layer>) => {
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const nudgeLayer = useCallback((id: string, x: number, y: number) => {
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, x, y } : l)));
  }, []);

  const reorderLayer = useCallback((id: string, dir: -1 | 1) => {
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }, []);

  const duplicateLayer = useCallback(
    (id: string) => {
      setLayers((ls) => {
        const i = ls.findIndex((l) => l.id === id);
        if (i < 0) return ls;
        const copy: Layer = {
          ...ls[i],
          id: `layer_copy_${Date.now()}`,
          name: `${ls[i].name} copy`,
        };
        const next = [...ls];
        next.splice(i + 1, 0, copy);
        setSelectedLayerId(copy.id);
        return next;
      });
      notify("Layer duplicated");
    },
    [notify]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      setLayers((ls) => {
        const next = ls.filter((l) => l.id !== id);
        setSelectedLayerId(next[next.length - 1]?.id ?? null);
        return next;
      });
      notify("Layer deleted");
    },
    [notify]
  );

  const flatten = useCallback(async () => {
    if (!layers.length || processing || exporting) return;
    setProcessing("Flattening layers...");
    try {
      const out = await flattenLayers(layers, dims.w, dims.h);
      const previous = photo.src;
      setPhotos((ps) =>
        ps.map((p) =>
          p.id === currentId
            ? {
                ...p,
                src: out.url,
                width: out.width,
                height: out.height,
                originalSrc: p.originalSrc ?? previous,
                originalWidth: p.originalWidth || p.width,
                originalHeight: p.originalHeight || p.height,
              }
            : p
        )
      );
      setLayers([]);
      setSelectedLayerId(null);
      setLastExport(null);
      notify("Layers flattened", `${out.width} × ${out.height}px`);
    } catch {
      notify("Flatten failed", "Could not composite the layer stack.");
    } finally {
      setProcessing(null);
    }
  }, [layers, dims, photo.src, currentId, processing, exporting, notify]);

  // discard layers whenever the underlying image changes
  useEffect(() => {
    setLayers([]);
    setSelectedLayerId(null);
  }, [currentId]);

  const uploadFont = useCallback(
    async (file: File) => {
      try {
        const font = await addCustomFont(file, customFonts);
        setCustomFonts((fs) => [...fs, font]);
        setText((t) => ({ ...t, font: font.id }));
        notify("Font installed", `${font.label} is ready to use.`);
      } catch (err) {
        notify("Font not added", err instanceof Error ? err.message : "Unsupported file.");
      }
    },
    [customFonts, notify]
  );

  const deleteFont = useCallback(
    (id: string) => {
      setCustomFonts((fs) => removeCustomFont(id, fs));
      setText((t) => (t.font === id ? { ...t, font: "display" } : t));
      notify("Font removed");
    },
    [notify]
  );

  /* -------------------------------- batch mode ------------------------------- */
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [batchSelected, setBatchSelected] = useState<string | null>(null);
  const [batchExporting, setBatchExporting] = useState(false);
  const [overflowFiles, setOverflowFiles] = useState<string[]>([]);
  const [csvManifest, setCsvManifest] = useState<CsvRow[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);

  const DEFAULT_TEXT: TextSpec = {
    value: "",
    font: "display",
    color: "#ffffff",
    size: 10,
    weight: 700,
    italic: false,
    shadow: true,
  };

  /** Plain blank template with example rows. */
  const downloadCsvTemplate = useCallback(() => {
    downloadCsv(buildTemplateCsv());
    notify("Template downloaded", "Fill it in and re-upload for large batches.");
  }, [notify]);

  /** Template pre-seeded with the real filenames the user tried to upload. */
  const downloadOverflowCsv = useCallback(() => {
    const seeds = overflowFiles.map((name) => ({ name }));
    downloadCsv(buildTemplateCsv(seeds), "pixstudio-batch-manifest.csv");
    notify("Manifest downloaded", `${overflowFiles.length} filenames included.`);
  }, [overflowFiles, notify]);

  const addBatchFiles = useCallback(
    (files: FileList) => {
      const incoming = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (!incoming.length) return;

      // CSV mode is the authorised path past the 10-image UI limit
      const limit = csvManifest.length ? Infinity : 10;
      if (batchItems.length + incoming.length > limit) {
        setOverflowFiles(incoming.map((f) => f.name));
        notify(
          "Batch Mode for More than 10 Images should use csv upload",
          "Download the CSV manifest to continue."
        );
        return;
      }

      const added: BatchItem[] = incoming.map((f, i) => {
        // apply styling from a matching CSV row when a manifest is loaded
        const row = csvManifest.find((r) => matchFilename(r.filename, f.name));
        return {
          id: `batch_${Date.now()}_${i}`,
          name: f.name,
          src: URL.createObjectURL(f),
          text: row ? csvToTextSpec(row) : { ...DEFAULT_TEXT },
          pos: { x: 0.5, y: 0.82 },
          watermark: { value: "", opacity: 55 },
        };
      });
      setBatchItems((xs) => [...xs, ...added]);
      setBatchSelected((cur) => cur ?? added[0]?.id ?? null);
      notify(
        `${added.length} image${added.length === 1 ? "" : "s"} added`,
        csvManifest.length ? "Styled from the CSV manifest." : undefined
      );
    },
    [batchItems.length, csvManifest, notify]
  );

  /** Load a CSV manifest that drives styling for an unlimited batch. */
  const loadCsvManifest = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const rows = parseBatchCsv(String(reader.result), customFonts);
          if (!rows.length) {
            notify("CSV empty", "No usable rows found — check the filename column.");
            return;
          }
          // restyle any already-loaded images that match a row
          setBatchItems((xs) =>
            xs.map((b) => {
              const row = rows.find((r) => matchFilename(r.filename, b.name));
              return row ? { ...b, text: csvToTextSpec(row) } : b;
            })
          );
          setCsvManifest(rows);
          notify(
            "CSV manifest loaded",
            `${rows.length} entr${rows.length === 1 ? "y" : "ies"} · image limit removed`
          );
        } catch {
          notify("CSV not readable", "Make sure it is a plain .csv file.");
        }
      };
      reader.readAsText(file);
    },
    [customFonts, notify]
  );

  const clearCsvManifest = useCallback(() => {
    setCsvManifest([]);
    notify("CSV manifest cleared", "10-image limit restored.");
  }, [notify]);

  const patchBatchText = useCallback((id: string, patch: Partial<TextSpec>) => {
    setBatchItems((xs) => xs.map((b) => (b.id === id ? { ...b, text: { ...b.text, ...patch } } : b)));
  }, []);

  const moveBatchText = useCallback((id: string, x: number, y: number) => {
    setBatchItems((xs) => xs.map((b) => (b.id === id ? { ...b, pos: { x, y } } : b)));
  }, []);

  const removeBatchItem = useCallback((id: string) => {
    setBatchItems((xs) => {
      const next = xs.filter((b) => b.id !== id);
      setBatchSelected((cur) => (cur === id ? next[0]?.id ?? null : cur));
      return next;
    });
  }, []);

  const applyStyleToAll = useCallback(() => {
    const src = batchItems.find((b) => b.id === batchSelected);
    if (!src) return;
    const { value: _v, ...style } = src.text;
    setBatchItems((xs) => xs.map((b) => ({ ...b, text: { ...b.text, ...style }, pos: { ...src.pos } })));
    notify("Style applied", `Matched ${batchItems.length} images.`);
  }, [batchItems, batchSelected, notify]);

  const applyTextToAll = useCallback(() => {
    const src = batchItems.find((b) => b.id === batchSelected);
    if (!src) return;
    setBatchItems((xs) => xs.map((b) => ({ ...b, text: { ...b.text, value: src.text.value } })));
    notify("Text applied", `Added the same text to ${batchItems.length} images.`);
  }, [batchItems, batchSelected, notify]);

  const patchBatchWatermark = useCallback((id: string, value: string, opacity: number) => {
    setBatchItems((xs) => xs.map((b) => b.id === id ? { ...b, watermark: { value, opacity } } : b));
  }, []);

  const applyWatermarkToAll = useCallback(() => {
    const src = batchItems.find((b) => b.id === batchSelected);
    if (!src?.watermark?.value.trim()) return;
    setBatchItems((xs) => xs.map((b) => ({ ...b, watermark: { ...src.watermark } })));
    notify("Watermark applied", `Watermarked ${batchItems.length} images.`);
  }, [batchItems, batchSelected, notify]);

  const clearBatch = useCallback(() => {
    setBatchItems([]);
    setBatchSelected(null);
    setCsvManifest([]);
    notify("Batch cleared");
  }, [notify]);

  const exportBatch = useCallback(async () => {
    if (!batchItems.length || batchExporting) return;
    setBatchExporting(true);
    setBatchProgress({ done: 0, total: batchItems.length });
    let ok = 0;
    for (let i = 0; i < batchItems.length; i++) {
      const it = batchItems[i];
      try {
        const img = await loadEditableImage(it.src);
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d");
        if (!ctx) throw new Error("no ctx");
        ctx.drawImage(img, 0, 0);

        const txt = it.text.value.trim();
        if (txt) {
          const def =
            FONTS.find((f) => f.id === it.text.font) ??
            customFonts.find((f) => f.id === it.text.font);
          const px = (it.text.size / 100) * c.height;
          if (def && document.fonts) {
            const q = "data" in def
              ? `${px}px "${def.family}"`
              : `${it.text.italic ? "italic " : ""}${it.text.weight} ${px}px "${def.family}"`;
            try {
              await document.fonts.load(q);
              await document.fonts.ready;
            } catch { /* fallback */ }
          }
          ctx.font = `${it.text.italic ? "italic " : ""}${it.text.weight} ${px}px ${fontStack(it.text.font, customFonts)}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = it.text.color;
          if (it.text.shadow) {
            ctx.shadowColor = "rgba(91,45,165,0.7)";
            ctx.shadowBlur = px * 0.3;
            ctx.shadowOffsetY = px * 0.06;
          }
          const lines = txt.split("\n");
          const lh = px * 1.15;
          lines.forEach((ln, k) => {
            ctx.fillText(ln, it.pos.x * c.width, it.pos.y * c.height + (k - (lines.length - 1) / 2) * lh);
          });
        }

        const watermark = it.watermark?.value.trim();
        if (watermark) {
          const px = Math.max(14, c.height * 0.04);
          ctx.save();
          ctx.globalAlpha = it.watermark.opacity / 100;
          ctx.font = `600 ${px}px ${fontStack(it.text.font, customFonts)}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "rgba(0,0,0,.75)";
          ctx.shadowBlur = px * 0.15;
          ctx.fillText(watermark, c.width * 0.96, c.height * 0.94, c.width * 0.85);
          ctx.restore();
        }

        const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.92));
        if (blob) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `${it.name.replace(/\.[^.]+$/, "")}_batch.jpg`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          ok++;
        }
      } catch { /* skip failed image */ }
      setBatchProgress({ done: i + 1, total: batchItems.length });
      await new Promise((r) => setTimeout(r, 320)); // let the browser flush each download
    }
    setBatchExporting(false);
    setBatchProgress(null);
    notify("Batch export complete", `${ok} of ${batchItems.length} images saved.`);
  }, [batchItems, batchExporting, customFonts, notify]);

  const filterCss = cssFilter(filters);

  /* ------------------------------ tool plumbing ----------------------------- */

  // reset transient tool state whenever the tool or the image changes
  useEffect(() => {
    setRect(FULL_RECT);
    setRatioId("free");
    setAngle(0);
    setLinked(true);
    setStrokeCount(0);
  }, [activeTool, activeNav, photo.src]);

  useEffect(() => {
    setRw(dims.w);
    setRh(dims.h);
  }, [dims.w, dims.h, activeTool]);

  const ratio = CROP_RATIOS.find((r) => r.id === ratioId)?.ratio ?? null;
  const ratioK = ratio && dims.w && dims.h ? (ratio * dims.h) / dims.w : null;

  const applyRatio = useCallback(
    (id: string) => {
      setRatioId(id);
      const r = CROP_RATIOS.find((x) => x.id === id)?.ratio ?? null;
      if (!r || !dims.w || !dims.h) return;
      const k = (r * dims.h) / dims.w;
      let w = Math.min(0.9, rect.w);
      let h = w / k;
      if (h > 0.9) {
        h = 0.9;
        w = h * k;
      }
      setRect({
        x: Math.min(Math.max(0, rect.x), 1 - w),
        y: Math.min(Math.max(0, rect.y), 1 - h),
        w,
        h,
      });
    },
    [dims.w, dims.h, rect]
  );

  const setWidth = useCallback(
    (v: number) => {
      const w = Math.max(16, Math.min(12000, v || 0));
      setRw(w);
      if (linked && dims.w) setRh(Math.round((w * dims.h) / dims.w));
    },
    [linked, dims.w, dims.h]
  );

  const setHeight = useCallback(
    (v: number) => {
      const h = Math.max(16, Math.min(12000, v || 0));
      setRh(h);
      if (linked && dims.h) setRw(Math.round((h * dims.w) / dims.h));
    },
    [linked, dims.w, dims.h]
  );

  const paneActive = PANE_TOOLS.includes(activeTool);
  const navPane = !paneActive && NAV_PANES.includes(activeNav) ? activeNav : "";
  const previewScale = dims.w && rw ? rw / dims.w : 1;

  // live CSS preview of the selected effect
  const extraFilter =
    navPane === "Effects" && effectId !== "none"
      ? (EFFECTS.find((e) => e.id === effectId) ?? EFFECTS[0]).css(effectAmount)
      : "";

  // marquee is used to place text & shapes
  const marquee = navPane === "Text" || navPane === "Elements";

  // vector preview drawn in image coordinates so it matches the baked output
  const overlay =
    marquee && dims.w && dims.h ? (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-[7]"
        viewBox={`0 0 ${dims.w} ${dims.h}`}
        preserveAspectRatio="none"
      >
        {navPane === "Text" &&
          (() => {
            const px = (text.size / 100) * dims.h;
            const stack =
              (FONTS.find((f) => f.id === text.font) ?? customFonts.find((f) => f.id === text.font))
                ?.stack ?? "sans-serif";
            const lines = text.value.split("\n");
            const cx = (rect.x + rect.w / 2) * dims.w;
            const cy = (rect.y + rect.h / 2) * dims.h;
            return (
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={text.color}
                fontSize={px}
                fontWeight={text.weight}
                fontStyle={text.italic ? "italic" : "normal"}
                fontFamily={stack}
                style={text.shadow ? { filter: `drop-shadow(0 ${px * 0.06}px ${px * 0.28}px rgba(91,45,165,0.65))` } : undefined}
              >
                {lines.map((ln, i) => (
                  <tspan key={i} x={cx} dy={i === 0 ? -((lines.length - 1) / 2) * px * 1.15 : px * 1.15}>
                    {ln}
                  </tspan>
                ))}
              </text>
            );
          })()}

        {navPane === "Elements" &&
          (() => {
            const x = rect.x * dims.w;
            const y = rect.y * dims.h;
            const w = rect.w * dims.w;
            const h = rect.h * dims.h;
            const cx = x + w / 2;
            const cy = y + h / 2;
            const common = {
              fill: element.filled ? element.color : "none",
              stroke: element.color,
              strokeWidth: element.filled ? 0 : element.stroke,
              strokeLinejoin: "round" as const,
              strokeLinecap: "round" as const,
              opacity: element.opacity / 100,
            };
            if (element.shape === "rect")
              return <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.06} {...common} />;
            if (element.shape === "ellipse") return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...common} />;
            if (element.shape === "triangle")
              return <polygon points={`${cx},${y} ${x + w},${y + h} ${x},${y + h}`} {...common} />;
            if (element.shape === "line")
              return (
                <line
                  x1={x}
                  y1={y + h}
                  x2={x + w}
                  y2={y}
                  stroke={element.color}
                  strokeWidth={element.stroke}
                  strokeLinecap="round"
                  opacity={element.opacity / 100}
                />
              );
            if (element.shape === "arrow") {
              const head = Math.min(w, h) * 0.28;
              return (
                <g opacity={element.opacity / 100}>
                  <line
                    x1={x}
                    y1={y + h / 2}
                    x2={x + w - head}
                    y2={y + h / 2}
                    stroke={element.color}
                    strokeWidth={element.stroke}
                    strokeLinecap="round"
                  />
                  <polygon
                    points={`${x + w},${y + h / 2} ${x + w - head},${y + h / 2 - head * 0.62} ${x + w - head},${y + h / 2 + head * 0.62}`}
                    fill={element.color}
                  />
                </g>
              );
            }
            return <polygon points={starPoints(cx, cy, w / 2, h / 2)} {...common} />;
          })()}
      </svg>
    ) : undefined;

  const batchMode = activeNav === "Batch";
  const batchPane = batchMode ? (
    <BatchPane
      items={batchItems}
      selected={batchItems.find((b) => b.id === batchSelected) ?? null}
      customFonts={customFonts}
      exporting={batchExporting}
      progress={batchProgress}
      onPatchText={patchBatchText}
      onApplyAll={applyStyleToAll}
      onApplyTextAll={applyTextToAll}
      onPatchWatermark={patchBatchWatermark}
      onApplyWatermarkAll={applyWatermarkToAll}
      onClearAll={clearBatch}
      onExportAll={exportBatch}
      onDownloadTemplate={downloadCsvTemplate}
      onLoadCsv={loadCsvManifest}
      onClearCsv={clearCsvManifest}
      csvCount={csvManifest.length}
      onClose={() => setActiveNav("Edit")}
    />
  ) : undefined;

  const layersPane =
    navPane === "Layers" ? (
      <LayersPane
        layers={layers}
        selectedId={selectedLayerId}
        layerMode={layerMode}
        busy={!!processing || exporting}
        onSelect={setSelectedLayerId}
        onPatch={patchLayer}
        onMove={reorderLayer}
        onDuplicate={duplicateLayer}
        onDelete={deleteLayer}
        onLayerize={layerize}
        onFlatten={flatten}
        onClose={() => setActiveNav("Edit")}
      />
    ) : undefined;

  const creativePane = navPane && navPane !== "Layers" ? (
    <CreativePane
      pane={navPane}
      busy={!!processing || exporting}
      rect={rect}
      natural={dims}
      effectId={effectId}
      setEffectId={setEffectId}
      amount={effectAmount}
      setAmount={setEffectAmount}
      text={text}
      setText={setText}
      element={element}
      setElement={setElement}
      customFonts={customFonts}
      onUploadFont={uploadFont}
      onRemoveFont={deleteFont}
      onAction={applyBasicEdit}
      onClose={() => setActiveNav("Edit")}
    />
  ) : undefined;

  const toolPane = paneActive ? (
    <ToolPane
      tool={activeTool}
      natural={dims}
      busy={!!processing || exporting}
      rect={rect}
      ratioId={ratioId}
      onRatio={applyRatio}
      angle={angle}
      setAngle={setAngle}
      rw={rw}
      rh={rh}
      setWidth={setWidth}
      setHeight={setHeight}
      linked={linked}
      setLinked={setLinked}
      brush={brush}
      setBrush={setBrush}
      strokeCount={strokeCount}
      onAction={applyBasicEdit}
      onCommitPaint={() => paintApi.current?.commit()}
      onUndoStroke={() => paintApi.current?.undo()}
      onClearStrokes={() => paintApi.current?.clear()}
      onClose={() => setActiveTool("")}
    />
  ) : undefined;

  /* --------------------------------- render --------------------------------- */

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col text-ink-strong">
      <Header
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        zoom={zoom}
        onZoom={setZoom}
        panMode={panMode}
        onTogglePan={() => setPanMode((p) => !p)}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onNotify={notify}
        theme={theme}
        onTheme={setTheme}
      />

      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        <NavSidebar active={activeNav} onSelect={onSelectNav} />
        {!batchMode && (
        <ToolsPanel
          activeTool={activeTool}
          onSelect={onSelectTool}
          layersMode={navPane === "Layers"}
          layerCount={layers.length}
          layerMode={layerMode}
          setLayerMode={setLayerMode}
          subject={subject}
          setSubject={setSubject}
          prompt={prompt}
          setPrompt={setPrompt}
          busy={!!processing || exporting}
          onLayerize={layerize}
          onFlatten={flatten}
        />
        )}
        {batchMode ? (
          <BatchWorkspace
            items={batchItems}
            selectedId={batchSelected}
            customFonts={customFonts}
            exporting={batchExporting}
            progress={batchProgress}
            onSelect={setBatchSelected}
            onRemove={removeBatchItem}
            onUpload={addBatchFiles}
            onMoveText={moveBatchText}
            csvCount={csvManifest.length}
          />
        ) : (
        <CanvasArea
          photo={photo}
          photos={photos}
          filterCss={filterCss}
          zoom={zoom}
          onZoom={setZoom}
          panMode={panMode}
          showGrid={showGrid}
          processing={processing}
          exporting={exporting}
          activeTool={activeTool}
          extraFilter={extraFilter}
          marquee={marquee}
          overlay={overlay}
          layers={layers}
          selectedLayerId={selectedLayerId}
          onNudgeLayer={nudgeLayer}
          rect={rect}
          setRect={setRect}
          ratioK={ratioK}
          angle={angle}
          previewScale={previewScale}
          brush={brush}
          strokeCount={strokeCount}
          onStrokeCount={setStrokeCount}
          paintApi={paintApi}
          onSelectPhoto={selectPhoto}
          onUpload={upload}
          onImageLoaded={(w, h) => {
            setDims({ w, h });
            setPhotos((ps) =>
              ps.map((p) =>
                p.id === currentId
                  ? {
                      ...p,
                      width: p.width || w,
                      height: p.height || h,
                      originalWidth: p.originalWidth || w,
                      originalHeight: p.originalHeight || h,
                      originalSrc: p.originalSrc ?? p.src,
                    }
                  : p
              )
            );
          }}
          onBasicEdit={applyBasicEdit}
          onNotify={notify}
        />
        )}
        <AdjustPanel
          collapsed={!panelOpen}
          toolPane={batchPane ?? toolPane ?? layersPane ?? creativePane}
          filters={filters}
          onLive={handleLive}
          onCommit={handleCommit}
          activePreset={activePreset}
          onApplyPreset={applyPreset}
          onReset={resetAll}
          photo={photo}
          dims={dims}
          exporting={exporting}
          lastExport={lastExport}
          onExport={doExport}
          onRunAi={runAi}
          processing={!!processing}
          onNotify={notify}
        />

        {/* collapse / expand edge handle */}
        <button
          onClick={() => setPanelOpen((o) => !o)}
          title={panelOpen ? "Collapse right panel" : "Expand right panel"}
          className={`absolute top-1/2 -translate-y-1/2 z-30 h-12 w-[16px] flex items-center justify-center rounded-l-xl border border-r-0 border-line glass text-faint hover:text-accent shadow-[-8px_0_20px_rgba(91,45,165,0.4)] transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            panelOpen ? "right-[248px] xl:right-[286px]" : "right-0"
          }`}
        >
          {panelOpen ? <PanelRightClose size={13} /> : <PanelRightOpen size={13} />}
        </button>
      </div>

      {/* --------------------------- csv overflow dialog -------------------------- */}
      {overflowFiles.length > 0 && (
        <CsvDialog
          filenames={overflowFiles}
          onDownload={downloadOverflowCsv}
          onDismiss={() => setOverflowFiles([])}
        />
      )}

      {/* ------------------------------ toast rail ------------------------------ */}
      {toast && (
        <div
          key={toast.key}
          className="toast-pop fixed bottom-[84px] left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 pl-3 pr-4 py-2.5 rounded-2xl glass glass-sheen border border-linelight shadow-[0_16px_48px_rgba(91,45,165,0.6)]"
        >
          <span
            className={
              toast.ai
                ? "w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shrink-0"
                : "w-7 h-7 rounded-xl btn-accent flex items-center justify-center shrink-0"
            }
          >
            {toast.ai ? <Sparkles size={13} /> : <CheckCircle2 size={14} />}
          </span>
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold leading-tight">{toast.title}</span>
            {toast.detail && (
              <span className="block text-[10.5px] text-faint leading-tight mt-0.5 max-w-[280px] truncate">
                {toast.detail}
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
