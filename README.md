# The Museum of Memories

**Status:** Phase 2.2 — Camera Controls, Geometry & Diagnostics Hardening (developer preview)

**Working branch:** `phase2-camera-hardening` — uncommitted working tree on top of verified `016efcc4e176e5d45817a77613322633c395458c`. `main`, the production deployment, and protected configuration are untouched.

**Production Worker URL:** `https://museum-of-memories.mdhosainp414.workers.dev`

The Museum of Memories is a long-term project to build a mobile-first, cinematic, interactive 3D museum website. Over future phases, it will house a palace-like multi-floor 3D museum featuring Story Mode, Free Mode, a controllable 3D character, spatial galleries for photos and videos, and a dedicated administration panel.

Phase 2 / 2.1 built the interactive Three.js / React Three Fiber palace museum vertical slice; Phase 2.2 hardens its camera collision, routing, and free inspection controls (a custom hybrid **Look + Orbit** camera), shares rendered and collision geometry, fixes stair and portal geometry, adds honest renderer diagnostics, and tightens domain guards — all on top of the audited Phase 1 domain model and the unchanged Cloudflare Workers Static Assets configuration.

## What Is Included in Phase 2 / 2.2

- Full-screen 3D palace development preview with 4 collision-protected, cinematic developer camera presets (`Exterior`, `Grand Hall`, `First Gallery`, `Internal Staircase`), a `Look` / `Orbit` mode toggle, a collapsible developer `Diagnostics` panel, and a toggle to the preserved Phase 1 foundation view
- Connected European neoclassical palace vertical slice: **Exterior → Unified Extruded Entrance Stairs → Main Door (fixed open) → Grand Hall → First Gallery (+ East/West Wings) → North Salon & Unified Extruded Bifurcated Internal Staircase**
- **Hybrid Look / Orbit inspection camera (`CameraRig.tsx`, `cameraControls.ts`, `cameraCollision.ts`):**
  - `OrbitControls` has been **removed**; `CameraRig.tsx` uses custom pointer, pinch, wheel and keyboard controls backed by the pure, collision-aware `cameraControls.ts` controller, and only collision-verified states are committed to the rendered camera
  - **`Look` (default):** one-finger/mouse drag rotates from the current lens position without moving or jamming beside walls, columns, floors or ceilings; pinch, scroll and W/S move along the view ray; A/D strafes. Movement and strafing sweep through doors, arches and portals but stop before walls, floors, ceilings and solids
  - **`Orbit`:** explicit toggle that preserves the lens position and view direction (both modes share the `±1.4 rad` pitch limit, so toggling never snaps). Drag circles a nearby focal point chosen along the view ray (`DEFAULT_ORBIT_RADIUS = 2.8 m`, pulled to 60% of free distance when facing a wall/floor/ceiling/bound); pinch, scroll and W/S zoom between `0.08 m` and `7.5 m`; A/D rotate. Orbit steps are capped at `0.06 rad`, radius pull-in is at most 20% per step and recovery at most 12% per step (minimum 2 cm); a blocked chord rotates in place and re-anchors its pivot along the new view ray, so rotation never jams
  - **Collision & bounds:** world-space clearance of `0.32 m` for the lens, `0.06 m` for look/orbit targets, plus a `0.005 m` sweep skin; `CAMERA_TARGET_BOUNDS` is widened to `x ±36 m`, `y 0.05..20 m`, `z -43..50 m` and `CAMERA_POSITION_BOUNDS` sits strictly inside it at `x ±34 m`, `y 0.35..18 m`, `z -41.5..47 m`. The portico back corridor has 21 clearance-verified `INSPECTION_HUBS` at `z = 9.2 m` (`y ∈ {3.4, 6.5, 9.0}`, `x ∈ {-6, -5.2, -3.15, 0, 3.15, 5.2, 6}`) between the front columns so valid manual poses there route to every preset
  - Verified straight-segment transitions with smooth easing and **exact** waypoint arrival for all 12 ordered preset pairs, 9 arbitrary safe manual origins, and portico corridor poses; manual input cancels an active transition and re-sweeps from the previous committed pose, while reduced-motion and confirmed-software renderers use fast verified transitions
  - **Room-aware routing:** visibility-graph routing (explicit endpoint connections plus tested hubs, deterministic Dijkstra) validates every lens and target segment; `buildSafeTransitionPath` returns `null` when a requested pose is unsafe or disconnected. Lens sweeps start from the previous safe position and recover deterministically from embedded starts, so they never cut corners through walls, doors, stair soffits or floors
  - **Presets:** authored, collision-verified poses with stronger cinematic framing, plus a narrow-portrait vertical-FOV lift (`effectivePresetFov`, up to `+8°` capped at `72°`) so interior views remain usable on mobile portrait screens:
    - `Exterior`: `(13, 11.5, 46.5) → (4, 7.2, 8.5)`, `fov 54`
    - `Grand Hall`: `(11.0, 2.8, 7.2) → (-5.0, 5.8, -4.8)`, `fov 62`
    - `First Gallery`: `(9, 2.8, -10.5) → (-3.4, 3.0, -21.5)`, `fov 62`
    - `Internal Staircase`: `(-11.0, 9.2, -24.8) → (3.4, 5.4, -30.8)`, `fov 66`
- **Single source of truth for rendered and colliding geometry (`inspectionGeometry.ts`):**
  - Exterior and interior stair treads, upper stair slices with sloped underside planes, entrance cheek walls/caps, threshold sill, both fixed-open door leaves, jambs, fanlight, portal surrounds (jambs/lintel/frieze/keystone), stair newels/supports/piers/rails, hall balconies and rails, wing ceilings/roofs, ceiling/skylight/chandelier volumes, portico entablature/cornice/pediment, central roof stack, topiary planters, columns, and all 100 Ground Floor frames
  - Non-axis-aligned pieces use convex `CollisionPlane` half-spaces, so the actual rotated doors, sloping rails, pediment, and tapered stair soffits are swept rather than approximated by their bounding boxes
- **Stair geometry fixes (`stairGeometry.ts`):**
  - Upper return carriage soffit is one straight tapered line (`upperStairSoffitY(z)`) joining the mid-landing underside (`y = 3.64 m`) to the upper-landing underside (`y = 6.42 m`); the previous `0.28 m` inset mismatch is gone
  - Each upper tread slice is paired with an angled underside collision plane, keeping the air below the return open
  - Stair profile validation rejects non-finite, doubled-back, self-intersecting, or zero-area profiles; precision-scale earcut cap slivers are discarded before normal generation
- **Renderer diagnostics & lifecycle (`rendererDiagnostics.ts`, `MuseumCanvas.tsx`, `MuseumScene.tsx`):**
  - WebGL 2 capability probe; renderer classification is three-state: **confirmed hardware**, **confirmed software** (SwiftShader/llvmpipe/etc.), or **unknown** — a masked/restricted renderer string is never reported as hardware
  - Live context state (`starting` / `active` / `lost` / `unsupported` / `error`) with stale statistics cleared on loss or error; `webglcontextlost` / `webglcontextrestored` listeners are owned by the mounted renderer and detached on retry/unmount; the PMREM environment is rebuilt on restoration/remount. Listener lifecycle, repeated retry, and `lost → active` transitions are unit-tested; restoration after a real browser GPU context loss was **not** demonstrated on this device, so manual `Retry 3D Preview` is the documented recovery path
  - `Retry 3D Preview` / `Open Foundation Info` fallback with accessible status text, and an error boundary that logs caught scene errors
- **Overlay accessibility (`PreviewOverlay.tsx`):** the compact Diagnostics button now has an accessible name at every width; all overlay buttons have at least a 44 px minimum height, and the camera-views collapse control is 44×44 px; the `Look` / `Orbit` toggle exposes `aria-pressed` with mode-specific drag/zoom/move status and keyboard hints; the overlay is `inert` behind the graphics fallback; blocked transitions surface a `No clear route to that view` status
- **Domain boundary hardening (`museumFoundation.ts`, `tsconfig.json`):**
  - Runtime guards reject boxed/non-string values and unknown floor kinds instead of coercing them; `getFixedSlotCountForFloor` and `buildFloorSlotIds` validate kinds explicitly
  - Friend display order must be a safe positive integer; generated opaque tokens regenerate until they contain a letter, matching the supplied-token validator; ground records reject inherited `friendId` properties
  - `reorderFloorDisplay` returns `ReorderedFloorIdentity<T>` so the returned `displayOrder` type reflects the reorder instead of preserving a stale literal; `exactOptionalPropertyTypes` is enabled
- **Tests:** `47` automated tests (13 domain tests for the Phase 1 model and Phase 2.2 guards, 3 spatial layout tests, 20 geometry/camera/collision/stair/portal/renderer/context-lifecycle tests, and 11 hybrid camera-controller tests) covering every fix above — including Look rotation beside walls, dolly/strafe collision stops, mode guards, orbit pivot placement, smooth pull-in/recovery, full-circle orbit safety, pitch-preserving Look/Orbit toggles, zoom limits, preset framing projections across landscape and portrait aspects, route coverage for 12 preset pairs, 9 manual origins and portico corridor poses, and seeded incremental fuzz sessions
- **Metadata & docs:** `index.html`, `metadata.json`, `App.tsx`, `PreviewOverlay.tsx`, `README.md`, `docs/PHASE2_DESIGN.md`, and `docs/PHASE2_CHECKLIST.md` describe Phase 2.2; the Phase Plan still contains exactly five top-level phases
- Preserved Phase 1 domain invariants, `wrangler.jsonc`, `bun.lock`, `vite.config.ts`, and the Phase 1 foundation information view; `package.json` differs only by adding `src/museum3d/camera/cameraControls.test.ts` to the `test` and `build` scripts

## Verified in Phase 2.2 (Linux, Ubuntu 24.04 ARM64 PRoot)

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | **Passed**, 0 errors (also runs inside `bun run build`) |
| Tests (`bun run test` / inside `bun run build`) | **Passed 47/47** (13 domain + 3 layout + 20 geometry/camera/diagnostics + 11 hybrid camera controls), 0 failed, 0 skipped |
| Production build (`bun run build`) | **Passed** in Linux Ubuntu 24.04 ARM64 PRoot with Node `24.24.0` and Bun `1.5.0`; `dist/index.html` `1.21 kB` (`0.56 kB` gzip), `dist/assets/index-ZpSqkXo5.js` `1,247.42 kB` (`341.50 kB` gzip, `1,247,423` bytes), `dist/assets/index-BxGgh99w.css` `22.68 kB` (`5.34 kB` gzip, `22,684` bytes), plus `dist/.assetsignore` and `dist/wrangler.json` |
| SHA-256 | JS `d702f17b30dcfccf5bff7b850b318f52427bb329220cdc1bf15fedbe8b597fef`; CSS `d8d9f3ad6ecf246ce597fef6ff0426d2c185c8b1ced475eaa2fb36c1298f6fbd`; `index.html` `98aaac483b88f44f8e98fc3a3ef885ce1156ed54e06641821018ea7018b2b6a3` |
| Wrangler dry run | **Passed** with Wrangler `4.177.0` using the generated `dist/wrangler.json` (`Read 10 files from the assets directory`, `Total Upload: 0.32 KiB / gzip: 0.23 KiB`, `No bindings found.`, nothing uploaded) |
| Protected configuration | `git status`/`git diff` confirm `wrangler.jsonc`, `bun.lock`, `vite.config.ts`, `.env.example`, `docs/PHASE_PLAN.md`, `docs/PHASE1_CHECKLIST.md`, and `src/components/` are unchanged; `package.json` changes only the `test`/`build` scripts to include the new camera test file |

### Browser / device limitations (honest status)

- **No palace screenshots were captured.** Headless Chromium `158` on this Android/PRoot host renders the first WebGL frame under SwiftShader, reports stats once (`567` draw calls, `35,603` triangles, `463` geometries, `12` textures, `100` Ground Floor slots, software renderer), and then the GPU process segfaults (`signal 11`) as soon as a screenshot/`ReadPixels` readback is requested. Re-running with `--in-process-gpu` crashed the whole browser at the same point. Only the DOM fallback ("Graphics Context Interrupted") could be captured (`1440×900`), and it is not a palace view.
- The in-app browser was not attached to this session, so desktop (`1440×900`) and mobile (`390×844`) palace views could not be reviewed interactively, and the narrow-screen layout of an open Diagnostics panel remains browser-unverified. The new Look/Orbit interactions and preset framing were verified through controller unit tests, projection checks and collision simulations rather than live browser interaction.
- No physical Android GPU/device testing or real FPS measurement was performed; statistics are software-renderer counters, not frame-time evidence.
- Native Termux cannot install/run `workerd` (`Unsupported platform: android arm64 LE`) or execute package bin shebangs (no `/usr/bin/env`); verification used the Linux PRoot environment described above.

## What Is Explicitly Deferred (Phase 3+)

The following are **not** implemented in Phase 2:

- Story Mode, vertical scroll timeline, and Story reset
- Free Mode, virtual joystick, and character walking / animation / collision
- Bidirectional Story ↔ Free Mode transitions
- Fullscreen media viewer
- Admin Panel and authentication
- Cloudflare Worker API endpoints / backend server
- Google Drive, Google Picker, and OAuth
- Supabase / PostgreSQL database integration
- File uploads, media streaming, or PWA installation

## Production Architecture

| Concern | Platform |
| --- | --- |
| Source of truth | GitHub (`HasibBot4u/museum-of-memories`) |
| Frontend hosting & future API | Cloudflare Workers with Static Assets (single Worker deployment) |
| Vite-to-Workers integration | `@cloudflare/vite-plugin` + `wrangler.jsonc` |
| Future database, auth, roles & permissions | Supabase (PostgreSQL) |
| Future physical photo & video storage | Google Drive (dedicated Museum Library & Google Picker) |
| 3D Museum Engine | Three.js (`0.188.0`) / React Three Fiber (`9.8.2`) |
| Development environment only | Google AI Studio |

## Package Manager & Scripts

Use **Bun** consistently across local development and Cloudflare builds (`bun.lock` is committed; do not add competing lockfiles). The verified build used Bun `1.5.0` and Linux Node `24.24.0`; native Android/Termux has the `workerd` platform limitation noted above.

```bash
bun install        # Install dependencies from bun.lock
bun run dev        # Start local Vite dev server on port 3000
bun run typecheck  # Run TypeScript type checking (tsc --noEmit)
bun run test       # Run domain, spatial layout, and geometry/camera unit tests
bun run build      # Typecheck, run all unit tests, and build Vite + Worker output into dist/
bun run preview    # Preview the production build locally
bun run clean      # Remove generated dist/ output only
```

## Project Structure

```text
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PHASE1_CHECKLIST.md
│   ├── PHASE2_CHECKLIST.md
│   ├── PHASE2_DESIGN.md
│   ├── PHASE_PLAN.md
│   ├── PROJECT_CHARTER.md
│   ├── SECURITY_BASELINE.md
│   └── V1_DECISIONS.md
├── src/
│   ├── components/
│   │   ├── FoundationStructureSection.tsx
│   │   ├── HeroSection.tsx
│   │   ├── MuseumFooter.tsx
│   │   ├── MuseumHeader.tsx
│   │   ├── Phase1FoundationView.tsx
│   │   └── UpcomingModesSection.tsx
│   ├── config/
│   │   ├── museumFoundation.test.ts
│   │   └── museumFoundation.ts
│   ├── museum3d/
│   │   ├── architecture/
│   │   │   ├── EntranceStairs.tsx
│   │   │   ├── GalleryRoom.tsx
│   │   │   ├── GrandHall.tsx
│   │   │   ├── InternalStaircase.tsx
│   │   │   ├── MainEntrance.tsx
│   │   │   ├── MuseumExterior.tsx
│   │   │   └── MuseumFloorSystem.tsx
│   │   ├── camera/
│   │   │   ├── cameraCollision.ts
│   │   │   ├── cameraControls.test.ts
│   │   │   ├── cameraControls.ts
│   │   │   └── CameraRig.tsx
│   │   ├── components/
│   │   │   ├── ArchitecturalColumn.tsx
│   │   │   ├── DecorativeTrim.tsx
│   │   │   └── InstancedEmptyFrames.tsx
│   │   ├── layout/
│   │   │   ├── friendFloorLayout.ts
│   │   │   ├── groundFloorLayout.ts
│   │   │   ├── inspectionGeometry.ts
│   │   │   ├── museumCoordinates.ts
│   │   │   ├── museumDimensions.ts
│   │   │   ├── museumGeometry.test.ts
│   │   │   ├── museumLayout.test.ts
│   │   │   ├── museumStructure.ts
│   │   │   └── stairGeometry.ts
│   │   ├── materials/
│   │   │   ├── museumMaterials.ts
│   │   │   └── palette.ts
│   │   ├── MuseumCanvas.tsx
│   │   ├── MuseumScene.tsx
│   │   ├── PreviewOverlay.tsx
│   │   └── rendererDiagnostics.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── wrangler.jsonc
```

## Documentation

- [Project Charter](docs/PROJECT_CHARTER.md)
- [V1 Confirmed Decisions](docs/V1_DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Phase Plan](docs/PHASE_PLAN.md)
- [Security Baseline](docs/SECURITY_BASELINE.md)
- [Phase 1 Checklist](docs/PHASE1_CHECKLIST.md)
- [Phase 2 Design](docs/PHASE2_DESIGN.md)
- [Phase 2 Checklist](docs/PHASE2_CHECKLIST.md)

## Deploying to Cloudflare Workers via GitHub

This project uses **Cloudflare Workers Static Assets** via `@cloudflare/vite-plugin` and the committed root-level `wrangler.jsonc` — **not** Cloudflare Pages. No deploy, merge, or push was performed for Phase 2.2.

- **Build command:** `bun run build`
- **Deploy command:** `bunx wrangler deploy`
- **Required environment variables:** None (do not add a Gemini API key or any private secret to the frontend build).
