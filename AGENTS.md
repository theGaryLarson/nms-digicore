# Repository Guidelines

## Project Structure & Module Organization
- `app/` — Next.js App Router UI. Components in `app/components/`; global styles in `app/globals.css`.
- `app/components/galaxy/` — Map engine (`MapCanvas`, `engine`, `Layers`, dev star generator).
- `lib/util/` — Reusable TypeScript helpers (e.g., `rendererInfo.ts`, `helpers.ts`).
- `public/` — Static assets (images, fonts, audio).
- `types/` — Ambient types (`*.d.ts`).
- `scripts/` — Utility scripts (e.g., `ttf2woff2.mjs`).
- Config: `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`.

## Build, Test, and Development Commands
- `npm run dev` — Start dev server (Turbopack).
- `npm run build` — Production build.
- `npm start` — Serve production build.
- `npm run lint` — ESLint checks.
- `npm run typecheck` — TypeScript checks (`tsc --noEmit`).
- Font conversion: `node scripts/ttf2woff2.mjs public/fonts/NMS-Glyphs-Tight.ttf`.

## Coding Style & Naming Conventions
- TypeScript strict mode; prefer `@/` absolute imports.
- 2-space indentation; fix lint before committing.
- Components: PascalCase; utilities: camelCase.
- Use CSS Modules (`*.module.css`) for component-scoped styles.

## Testing Guidelines
- Vitest configured. Run `npm test`. Initial tests cover `coords` and `data/loaders`.

## Commit & Pull Request Guidelines
- Commits: imperative subjects; Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`) preferred.
- PRs: summary, linked issues, test notes, and screenshots/GIFs for UI changes. Update docs when behavior changes.

## Security & Configuration Tips
- Do not commit secrets. Keep large binaries in `public/` only if necessary.
- `next.config.ts` enables the experimental React Compiler.

## Agent-Specific Instructions
- Scope: entire repo. Keep patches minimal and localized.
- Preserve structure and naming. Avoid unrelated reformatting.
- Do not move or rename public asset paths without discussion.

## Next Session Plan
- [x] Add `typecheck` script and TS `baseUrl` for `@/*`.
- [x] CI workflow (`.github/workflows/ci.yml`) and PR template.
- [x] Vitest setup + initial tests.
- [x] New map engine shell (`MapCanvas` + `SceneEngine` + `CameraRig`).
- [x] PointsLayer as additive light points; FPS; picking; click-to-select star.
- [ ] Deterministic star color/brightness from galactic coords (hash-based mapping).
- [ ] Selection highlight + `focusById(id)` camera API; zoom toward selection.
- [ ] List panel → click item highlights star and focuses camera.
- [ ] Performance: chunked loading, lazy regionization, memory guardrails.
- [ ] A11y: Keyboard support for keypad; visible focus states.
- [ ] Docs: Fix mojibake; keep README in sync with engine features.
 - [ ] Bug: Stars appear darker near camera and brighter far away � investigate constant-luminance rendering (sizeAttenuation, blending, color space/exposure).

## Proposed File Hierarchy
```
app/components/galaxy/
  MapCanvas/                  # React-only canvas shell (no Three imports)
    MapCanvas.tsx
    useFpsMeter.ts
    useResizeObserver.ts
  engine/                     # Headless Three scene + services (no React)
    SceneEngine.ts            # init, render loop, resize, dispose
    CameraRig.ts              # camera, controls, zoom constraints
    Culling.ts                # frustum + box/point tests
    Materials.ts              # shared materials (cache + dispose)
    Geometry.ts               # geometries (sphere, instanced buffers)
    Layers/                   # pluggable scene features
      PointsLayer.ts          # light-like points (THREE.Points); colors; picking
      BoxLayer.ts             # world bounds (AABB helper)
      GridLayer.ts            # XZ grid; step options
      RegionsLayer.ts         # sub-boxes + highlight API
      LabelsLayer.ts          # N/S/E/W (screen-space)
    types.ts                  # Layer, LayerContext, etc.
  data/                       # schemas + loaders (no UI/Three)
    schema.ts                 # zod schemas for datasets
    loaders.ts                # parse JSON/File/ArrayBuffer -> DTOs
    workers/
      parsePoints.worker.ts
  coords/                     # conversions & math (pure)
    portal.ts
    galactic.ts
    project.ts                # world <-> screen projection helpers
  ui/                         # small React controls (optional)
    DatasetLoader.tsx         # file input, drag-drop, URL load
    LayerToggles.tsx          # grid/box/regions/labels toggles
    ZoomControls.tsx
  util/
    rendererInfo.ts
    assert.ts
    perf.ts
```

## Roles and Contracts

### MapCanvas (React)
- Owns layout/sizing and FPS state updates.
- Exposes an imperative handle; hides Three.js details.
```ts
export type MapCanvasHandle = {
  setDataset(ds: Dataset): void;
  setRegions(regions: RegionDef[]): void;
  highlightRegion(id: string | null): void;
  setOptions(opts: Partial<MapOptions>): void; // grid, yScale, etc.
  dispose(): void;
};
```

### Engine (headless Three)
- Initializes renderer/scene/camera; manages render loop, resize, dispose.
- Provides shared caches for materials/geometry.
- Offers culling utilities and a simple layer lifecycle.

### Feature Layers (pluggable)
- PointsLayer: instanced spheres; CPU frustum culling to start; optional picking.
- BoxLayer: world AABB helper.
- GridLayer: XZ grid with step options.
- RegionsLayer: sub-boxes with highlight API.
- LabelsLayer: screen-space HTML labels (N/S/E/W).

### Data (schemas + loaders)
- Validate JSON via zod; return normalized `Dataset`.
- Use workers to parse large files off the main thread.

### Coords (pure math)
- Portal ↔ galactic ↔ world conversions; world centered at (0,0,0).
- Keep unit tests here when added.

### Example Usage
```ts
const ref = useRef<MapCanvasHandle>(null);

<MapCanvas ref={ref} height={520} />

<DatasetLoader onLoad={(ds) => ref.current?.setDataset(ds)} />

<LayerToggles onChange={(opts) => ref.current?.setOptions(opts)} />
```

### Encapsulation & Safety Rails
- No Three imports in React components beyond the canvas shell.
- Snapshot array props before use; avoid mutation.
- Centralize resource disposal; each layer implements `dispose()`.

### File Growth Guardrails
- Keep layer files under ~250 lines.
- Extract helpers (e.g., `PointsLayer.buildInstances.ts`) as needed.
- Keep a small `LayerOptions` per layer to avoid engine bloat.

### Next Concrete Steps
- Extract `GalaxyMap3D` into `MapCanvas` + `engine` + `Layers`.
- Move portal/galactic math to `coords/` and reuse in loaders.
- Add `MapCanvasHandle`; prefer imperative calls over prop churn.
