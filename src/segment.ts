import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

/**
 * Class indices emitted by SelfieMulticlass 256x256.
 * Ordered bottom -> top so the resulting stack reads naturally.
 */
export const SEGMENT_CLASSES: { index: number; name: string }[] = [
  { index: 0, name: "Background" },
  { index: 4, name: "Clothes" },
  { index: 2, name: "Body Skin" },
  { index: 3, name: "Face" },
  { index: 1, name: "Hair" },
  { index: 5, name: "Accessories" },
];

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          // CPU avoids a known category-scrambling bug with the GPU delegate on some browsers
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

export interface SegmentedPart {
  name: string;
  /** object URL of a PNG containing only this region, transparent elsewhere */
  url: string;
  /** share of the image covered, 0..1 */
  coverage: number;
}

/**
 * Runs multiclass person segmentation and returns one cut-out PNG per detected class.
 * Regions are mutually exclusive, so stacking them rebuilds the original image.
 */
export async function segmentImage(image: HTMLImageElement): Promise<SegmentedPart[]> {
  const segmenter = await getSegmenter();
  const w = image.naturalWidth;
  const h = image.naturalHeight;

  const result = segmenter.segment(image);
  const categoryMask = result.categoryMask;
  if (!categoryMask) throw new Error("No category mask returned");

  const mw = categoryMask.width;
  const mh = categoryMask.height;
  const mask = categoryMask.getAsUint8Array();

  // tally coverage so we can drop classes the model didn't find
  const counts = new Array(6).fill(0);
  for (let i = 0; i < mask.length; i++) counts[mask[i]]++;

  // full-resolution copy of the source, used as the paint source for every cut-out
  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sctx = src.getContext("2d");
  if (!sctx) throw new Error("Canvas unavailable");
  sctx.drawImage(image, 0, 0);

  const parts: SegmentedPart[] = [];

  for (const cls of SEGMENT_CLASSES) {
    const coverage = counts[cls.index] / mask.length;
    if (coverage < 0.004) continue; // ignore noise-level classes

    // 1. build an alpha stencil at mask resolution
    const stencil = document.createElement("canvas");
    stencil.width = mw;
    stencil.height = mh;
    const stctx = stencil.getContext("2d");
    if (!stctx) continue;
    const sten = stctx.createImageData(mw, mh);
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] === cls.index) {
        const o = i * 4;
        sten.data[o] = 255;
        sten.data[o + 1] = 255;
        sten.data[o + 2] = 255;
        sten.data[o + 3] = 255;
      }
    }
    stctx.putImageData(sten, 0, 0);

    // 2. cut the full-res image with the stencil; the upscale is bilinear,
    //    which feathers the boundary instead of leaving 256px stair-stepping
    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    const lctx = layer.getContext("2d");
    if (!lctx) continue;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = "high";
    lctx.drawImage(src, 0, 0);
    lctx.globalCompositeOperation = "destination-in";
    lctx.drawImage(stencil, 0, 0, w, h);
    lctx.globalCompositeOperation = "source-over";

    const blob = await new Promise<Blob | null>((res) => layer.toBlob(res, "image/png"));
    if (!blob) continue;
    parts.push({ name: cls.name, url: URL.createObjectURL(blob), coverage });
  }

  categoryMask.close();
  return parts;
}

/* ------------------------- text-prompted segmentation ------------------------ */

export type SubjectType = "person" | "place" | "animal" | "complex" | "custom";

export const SUBJECT_TYPES: {
  id: SubjectType;
  label: string;
  desc: string;
  prompts: string[];
}[] = [
  { id: "person", label: "Person", desc: "Hair, face, skin, clothes", prompts: [] },
  {
    id: "place",
    label: "Place",
    desc: "Sky, buildings, ground, water",
    prompts: ["the sky", "buildings", "trees and plants", "water", "the ground and road"],
  },
  {
    id: "animal",
    label: "Animal",
    desc: "Animal, ground, sky",
    prompts: ["an animal", "grass and plants", "the sky", "the ground"],
  },
  {
    id: "complex",
    label: "Complex",
    desc: "Main subject vs background",
    prompts: ["the main subject in focus", "the background"],
  },
];

const CLIPSEG_MODEL = "Xenova/clipseg-rd64-refined";
const TRANSFORMERS_CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0";

/* eslint-disable @typescript-eslint/no-explicit-any */
let clipsegPromise: Promise<any> | null = null;

/** Loaded from CDN at runtime so the heavy runtime never enters the app bundle. */
async function getClipSeg(): Promise<any> {
  if (!clipsegPromise) {
    clipsegPromise = (async () => {
      const lib: any = await import(/* @vite-ignore */ TRANSFORMERS_CDN);
      const { AutoTokenizer, AutoProcessor, CLIPSegForImageSegmentation, RawImage } = lib;
      const [tokenizer, processor, model] = await Promise.all([
        AutoTokenizer.from_pretrained(CLIPSEG_MODEL),
        AutoProcessor.from_pretrained(CLIPSEG_MODEL),
        CLIPSegForImageSegmentation.from_pretrained(CLIPSEG_MODEL),
      ]);
      return { tokenizer, processor, model, RawImage };
    })().catch((err) => {
      clipsegPromise = null;
      throw err;
    });
  }
  return clipsegPromise;
}

/** Turn a raw user phrase into a nicely cased layer name. */
function titleCase(s: string) {
  return s
    .replace(/^(the|a|an)\s+/i, "")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * Zero-shot, text-driven segmentation. Every prompt becomes one layer, and any
 * pixel not confidently claimed by a prompt collects into a final "Remaining" layer
 * so the stack still reconstructs the original image.
 */
export async function segmentByText(
  image: HTMLImageElement,
  prompts: string[]
): Promise<SegmentedPart[]> {
  const { tokenizer, processor, model, RawImage } = await getClipSeg();

  const w = image.naturalWidth;
  const h = image.naturalHeight;

  // CLIPSeg works from a 352x352 view of the image
  const view = document.createElement("canvas");
  view.width = w;
  view.height = h;
  const vctx = view.getContext("2d");
  if (!vctx) throw new Error("Canvas unavailable");
  vctx.drawImage(image, 0, 0);

  const raw = await RawImage.fromCanvas(view);
  const textInputs = tokenizer(prompts, { padding: true, truncation: true });
  const imageInputs = await processor(raw);
  const { logits } = await model({ ...textInputs, ...imageInputs });

  // logits: [nPrompts, 352, 352] (a single prompt may come back as [352,352])
  const dims = logits.dims as number[];
  const n = dims.length === 3 ? dims[0] : 1;
  const mh = dims[dims.length - 2];
  const mw = dims[dims.length - 1];
  const data = logits.data as Float32Array;
  const plane = mw * mh;

  const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
  const THRESHOLD = 0.4;

  // winner-takes-all per pixel so layers never overlap
  const owner = new Int16Array(plane).fill(-1);
  for (let px = 0; px < plane; px++) {
    let best = -1;
    let bestScore = THRESHOLD;
    for (let c = 0; c < n; c++) {
      const s = sigmoid(data[c * plane + px]);
      if (s > bestScore) {
        bestScore = s;
        best = c;
      }
    }
    owner[px] = best;
  }

  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sctx = src.getContext("2d");
  if (!sctx) throw new Error("Canvas unavailable");
  sctx.drawImage(image, 0, 0);

  const buildPart = async (name: string, match: (v: number) => boolean) => {
    let count = 0;
    const stencil = document.createElement("canvas");
    stencil.width = mw;
    stencil.height = mh;
    const stctx = stencil.getContext("2d");
    if (!stctx) return null;
    const sten = stctx.createImageData(mw, mh);
    for (let i = 0; i < plane; i++) {
      if (match(owner[i])) {
        count++;
        const o = i * 4;
        sten.data[o] = 255;
        sten.data[o + 1] = 255;
        sten.data[o + 2] = 255;
        sten.data[o + 3] = 255;
      }
    }
    const coverage = count / plane;
    if (coverage < 0.004) return null;
    stctx.putImageData(sten, 0, 0);

    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    const lctx = layer.getContext("2d");
    if (!lctx) return null;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = "high";
    lctx.drawImage(src, 0, 0);
    lctx.globalCompositeOperation = "destination-in";
    lctx.drawImage(stencil, 0, 0, w, h);
    lctx.globalCompositeOperation = "source-over";

    const blob = await new Promise<Blob | null>((res) => layer.toBlob(res, "image/png"));
    if (!blob) return null;
    return { name, url: URL.createObjectURL(blob), coverage } as SegmentedPart;
  };

  const parts: SegmentedPart[] = [];

  // unclaimed pixels first so they sit at the bottom of the stack
  const rest = await buildPart("Remaining", (v) => v === -1);
  if (rest) parts.push(rest);

  for (let c = 0; c < n; c++) {
    const part = await buildPart(titleCase(prompts[c]), (v) => v === c);
    if (part) parts.push(part);
  }

  return parts;
}
