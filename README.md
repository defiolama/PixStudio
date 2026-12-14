# PixStudio — Edit Beautifully · Create Freely

PixStudio is a glassy, in-browser image studio built with React, Vite and Tailwind CSS 4. It combines AI-powered enhancement and subject selection, tonal layer editing, rich typography, and a CSV-driven batch workspace — all running almost entirely on your device.

![PixStudio studio editor — Ocean theme, with tools sidebar, canvas and properties panel](docs/screenshot.jpg)

## Features

### Studio

- **Canvas editing** — crop (with presets and free ratio), resize, rotate and flip, with non-destructive re-edits.
- **Adjust panel** — brightness, contrast, saturation, temperature, tint, vibrance, sharpness and more, with presets like Portrait and Golden Hour.
- **Effects** — Blur, Mono, Sepia, Invert, Vintage, Cool, Warm, Dramatic, Fade, Bloom and Noir, each with an intensity slider.
- **Tonal layers** — separate Shadows / Midtones / Highlights bands, plus AI segmentation that splits a photo into Background, Clothes, Body Skin, Face, Hair and Accessories so each region can be graded independently.
- **Smart select** — MediaPipe-powered person segmentation, with text-prompt fallback for other subjects.
- **Brush & eraser** — paint masks directly on the canvas with a color palette.
- **Text & elements** — 16 built-in typefaces (Playfair Display, Inter, Dancing Script, Bebas Neue, Anton and more), custom font upload (stored locally), blend modes, and decorative shapes including star fields.
- **Layers pane** — reorder, blend and manage every element on the canvas.

### Batch workspace

- Queue multiple images and overlay editable text and a text watermark per image.
- **CSV-driven captions** — download a template CSV, fill in text / font / size / color / bold / italic / shadow per filename, re-import it, and every image is captioned automatically. Rows are matched to files by filename.
- Export the whole batch with a live progress indicator.

### Export

- Formats: **JPG**, **PNG** and **WebP** with High / Medium / Ultra quality.
- Images are rendered to canvas and encoded locally — no upload step.

### Look & feel

- **Three hand-crafted themes** — Amethyst, Ocean and Sunset — driven by a single CSS-variable contract, persisted across sessions.
- Glassmorphism UI, a marketing landing page with a live effects lab and studio demo, and light/dark-friendly theming.

### Accounts

- Optional **Google sign-in** via Firebase Authentication. Without Firebase configured the app still runs and shows a friendly "not configured" state instead of crashing.

## Privacy

Your photos are processed in the browser (canvas + local APIs) and never uploaded to a PixStudio server. Two things do reach the network:

- The MediaPipe segmentation model and WASM runtime are fetched from a CDN on first use.
- Google Fonts are loaded from Google's CDN; custom fonts you upload stay on your device (localStorage).

## Tech stack

| Layer      | Choice                                            |
| ---------- | ------------------------------------------------- |
| Framework  | React 19 + TypeScript                             |
| Build      | Vite 7 (single-file production bundle)            |
| Styling    | Tailwind CSS 4                                    |
| AI         | MediaPipe Tasks Vision (selfie multiclass 256px)  |
| Auth       | Firebase (Google provider)                        |
| Icons      | lucide-react                                      |

## Getting started

Prerequisites: [Node.js](https://nodejs.org) 18+ (or [Bun](https://bun.sh)). The repo ships with `bun.lock`, `package-lock.json` and `yarn.lock` — any package manager works.

```bash
# install
bun install        # or: npm install

# run the dev server (LAN-exposed by default)
bun run dev        # or: npm run dev

# production build + local preview
bun run build
bun run preview
```

### Firebase configuration (optional)

Google sign-in needs a Firebase web-app config. Copy the example env file and fill in your project's keys (Firebase console → Project settings → General → Your apps → SDK setup):

```bash
cp .env.example .env.local
```

| Variable                        | Description                  |
| ------------------------------- | ---------------------------- |
| `VITE_FIREBASE_API_KEY`         | Web API key                  |
| `VITE_FIREBASE_AUTH_DOMAIN`     | e.g. `my-app.firebaseapp.com`|
| `VITE_FIREBASE_PROJECT_ID`      | Project ID                   |
| `VITE_FIREBASE_STORAGE_BUCKET`  | Storage bucket               |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender ID                |
| `VITE_FIREBASE_APP_ID`          | App ID                       |

`.env.local` is git-ignored. If any variable is missing, the app boots without auth and the UI shows a "not configured" state.

## Deployment

The project includes a `firebase.json` for Firebase Hosting:

```bash
bun run build
firebase deploy --only hosting
```

`vite-plugin-singlefile` inlines the entire app into one `dist/index.html`, and Hosting serves immutable long-lived cache headers for assets with an SPA rewrite for all routes.

## Project structure

```
src/
├── App.tsx              # Studio shell: canvas, panes, export, batch orchestration
├── main.tsx             # Entry point
├── segment.ts           # MediaPipe multiclass person segmentation
├── data.ts              # Presets, effects, fonts, sliders, AI ops, element shapes
├── themes.ts            # Theme definitions + CSS variable contract
├── fonts.ts             # Custom font upload / persistence (localStorage)
├── csv.ts               # Batch CSV parse / generate / match helpers
├── firebase.ts          # Optional Firebase init from env vars
├── auth.tsx             # Auth state hooks
├── components/          # Header, NavSidebar, CanvasArea, ToolsPanel,
│                        # AdjustPanel, ToolPane, CreativePane, LayersPane,
│                        # CropOverlay, BatchWorkspace, BatchPane, CsvDialog,
│                        # LoginGate, UserMenu, ThemeMenu, Logo
└── landing/             # Marketing landing page + live studio demo
```

## Scripts

| Script           | Description                      |
| ---------------- | -------------------------------- |
| `dev`            | Start the Vite dev server        |
| `build`          | Production build to `dist/`      |
| `preview`        | Preview the production build     |

## Notes & limitations

- Segmentation runs on the **CPU delegate** deliberately — the GPU delegate has a known class-scrambling bug on some browsers.
- The batch CSV matcher links rows to images by filename; keep filenames unique.
- No automated tests yet — verify exports (JPG/PNG/WebP at each quality tier) manually after changes.
