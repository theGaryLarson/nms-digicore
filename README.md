# NMS Digicore — Portal & Galaxy Tools

A Next.js + TypeScript app for working with No Man’s Sky glyph/portal addresses and plotting locations on a 3D galaxy map.

> **Highlights**
> - Modular UI: `PortalAddressDisplay`, `GlyphKeypadPanel`, `AddressDetailsPanel` (+ `CoordinateConverterPanel`), `GalaxyMap3D`.
> - Safe, typed converters (`lib/util/coords.ts`): Portal ⇄ Galactic ⇄ Universe Address ⇄ Signed XYZ.
> - Galaxy dropdown powered by `GALAXY_LIST` (name + number + hex).
> - Audio click FX (lazy‑loaded) + beautiful glyph keypad (square keys).
> - 3D map with WebGPU → WebGL fallback, FPS reporting, instanced point markers.
> - New map engine (WIP): static starfield as points of light (additive), star picking; IDs shown as `XXXX:YYYY:ZZZZ` (galactic hex coords).
>
> **Design choices**
> - **Y scale = 1** (no ×16 stretch) so the scene matches in‑game proportions.
> - Everything above the fold on desktop; buttons remain perfectly square.
> - Star rendering (new engine): additive blending with constant pixel-size points (no size attenuation) for map readability; colors converted to linear from sRGB.

---

## Quick start

```bash
# Node 18+ recommended
npm i

npm run dev                 # next dev
npm run build && npm start  # production
npm run lint
npm run typecheck
```

The app uses the **Next.js app router**. Tailwind is configured via `globals.css` plus a tiny module for the address display spacing.

---

## Project layout (key files)

```
app/
  globals.css                      # Tailwind + shared panel/keycap helpers
  components/
    AddressDetailsPanel.tsx        # InfoCards + Converter at the bottom
    CoordinateConverterPanel.tsx   # Editable rows; converts back to glyphs
    ConverterRow.tsx               # Small input+copy row
    GalaxyMap3D.tsx                # Canvas scene (WebGPU→WebGL), FPS
    GlyphKeypadPanel.tsx           # Square keypad + mute/backspace/reset + galaxy dropdown
    PortalAddressDisplay.tsx       # Tight, full-width portal glyphs
lib/
  util/
    coords.ts                      # All conversions + parsing/formatting
    helpers.ts                     # Glyph labels, constants, cx, galaxy list
    rendererInfo.ts                # Helper to log renderer type (webgpu/webgl/ver)
public/
  audio/keyboard/mech/*            # Optional keypress fx (ogg/wav)
  fonts/NMS-Glyphs-Mono.(woff2|ttf)
```

Additional map engine (WIP):
```
app/components/galaxy/
  MapCanvas/                      # React shell
  engine/                         # Headless renderer + controls
    SceneEngine.ts, CameraRig.ts, Layers/(Points|Grid|Box).ts
  data/generateStars.ts           # Dev starfield generator
```

---

## Components & contracts

### `GlyphKeypadPanel`
Square 4×4 keypad (0–F). Props:
```ts
type Props = {
  muted: boolean;
  onToggleMute: () => void;
  onPress: (d: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  // Galaxy selector (top-right):
  galaxyHex?: string;
  onGalaxyChange?: (gg: string) => void;
}
```
- Keys are perfectly square via `aspect-square`. The inner grid uses an inset so corner digits never clip.
- Backspace / Mute / Reset are at the **top** row.

### `AddressDetailsPanel`
Shows `InfoCard`s for **P**, **SSS**, **YY**, **ZZZ**, **XXX**, and **Galaxy** (hex + decimal). The **converter** lives at the bottom and updates the canonical glyphs via its commit handlers.

### `CoordinateConverterPanel`
Editable rows (`ConverterRow`) for:
- **Portal Hex** (12 hex)
- **Glyph Digits** (12 of 0–F)
- **Galactic** (`XXXX:YYYY:ZZZZ:SSSS` — corner origin)
- **Universe Address** (`?? P SSS GG YY ZZZ XXX`)
- **Signed XYZ** (`x,y,z` with signed ranges)

Any valid paste **commits back** to glyphs with input sanitation. No manual memoization (simple derived values); invalid inputs are ignored safely.

### `GalaxyMap3D`
WebGPU → WebGL fallback on a single `<canvas>`. Props:
```ts
type PointInput =
  | { id?: string; hex12: string; color?: string }
  | { id?: string; galactic: { X:number; Y:number; Z:number }; color?: string };

type Props = {
  height?: number;                 // default 460
  points?: PointInput[];           // plotted as instanced spheres
  background?: number;             // hex, default 0x0b1220
  showGrid?: boolean;              // default true
  showBox?: boolean;               // default true
  onFpsAction?: (fps: number) => void; // ~0.5s cadence
};
```
- **Coordinate system**: Accepts portal hex or corner‑origin galactic coordinates. Internally:
  - Center galaxy at (0,0,0) by subtracting (2048,128,2048).
  - **No vertical stretch**: Y is **not** multiplied by 16.
- **Fallbacks**: Tries WebGPU (`WebGPURenderer`) if available on a secure origin, then high‑perf WebGL2/1, then permissive WebGL. If all fail, shows an unsupported banner.
- **FPS**: A lightweight sampler calls `onFpsAction(fps)`; the page renders it near the map title.

---

## Map Engine (WIP)

- Modes: Toggle between `GalaxyMap3D` (legacy) and `MapCanvas` (new engine) in the map tab header.
- Stars: The new engine renders a static starfield as points of light (additive blending; constant pixel size) for visual testing. Data is generated once via `app/components/galaxy/data/generateStars.ts`.
- Picking: Click a star to select it. Selected ID is shown as `XXXX:YYYY:ZZZZ` (galactic coords in hex).
- FPS: Both engines report FPS in the header.

Testing

- Run unit tests: `npm test` (Vitest). Initial tests cover conversion helpers and loaders.

## WebGPU / WebGL notes

- WebGPU typically requires a **secure context** (https) and supported hardware/driver. If not available, the app automatically falls back to WebGL.
- If WebGL context creation fails on some enterprise/VM setups, ensure **hardware acceleration** is enabled in the browser/OS. Software SwiftShader fallback is increasingly restricted by browsers.

You can log actual renderer details (dev only):
```ts
import { logRendererInfo } from "@/lib/util/rendererInfo";
// After renderer creation:
logRendererInfo(renderer);
```

---

## Styling & UX

- Tailwind utility classes, plus a few shared helpers:
  - `.panel`, `.panel-pad`, `.panel-gap`
  - `.nms-glyph` font face
  - `.keycap` grid for label/glyph/digit
- Keypad labels are small, glyphs scale via `clamp()`; corner hex digits never clip.
- Layout is tuned so **everything fits above the fold** at common desktop sizes.

---

## Audio (optional)

Mechanical keypress samples are lazy‑loaded on first interaction to keep cold‑start light. If the audio folder is missing, a simple square‑wave “beep” is used.

---

## Galaxy data

`helpers.ts` exposes:
- `GALAXY_LIST: {num:number; hex:string; name:string}[]`
- `GALAXY_HEX_TO_NAME`, `GALAXY_NUM_TO_NAME`, etc.

Use `galaxyHex` state to keep the page, keypad, and converters in sync (e.g., Universe Address’s `GG`).

---

## Extending

- Plot routes/edges between points in `GalaxyMap3D`.
- Bookmarkable URLs: `?addr=<hex12>&gg=<hex>`.
- Import/save custom POIs (JSON) and color‑code them.
- Mobile layout tweaks for keypad & panels.

---

## Troubleshooting

- **Blank canvas**: Check console for WebGPU/WebGL initialization errors. Verify HTTPS + hardware acceleration.  
- **Clipped corner digits**: Ensure you didn’t remove the absolute corner overlay from keypad buttons.  
- **Converter ignores input**: The rows intentionally no‑op on invalid strings; paste a fully‑formed value.

---

## Credits

- No Man’s Sky community research on galactic conversions.
- three.js & WebGPU/WebGL team(s).

---

## License

MIT (or your choice). See `LICENSE` if included.
