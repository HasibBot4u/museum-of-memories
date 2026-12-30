# The Museum of Memories

**Status:** Phase 2.1 — Critical 3D Geometry, Camera & Visual Stabilization

**Production Worker URL:** `https://museum-of-memories.mdhosainp414.workers.dev`

The Museum of Memories is a long-term project to build a mobile-first, cinematic, interactive 3D museum website. Over future phases, it will house a palace-like multi-floor 3D museum featuring Story Mode, Free Mode, a controllable 3D character, spatial galleries for photos and videos, and a dedicated administration panel.

Phase 2 / 2.1 builds and stabilizes the interactive Three.js / React Three Fiber palace museum vertical slice on top of the audited Phase 1 domain model and Cloudflare Workers Static Assets deployment configuration.

## What Is Included in Phase 2 / 2.1

- Full-screen 3D palace development preview with 4 collision-protected developer camera presets (`Exterior`, `Grand Hall`, `First Gallery`, `Internal Staircase`), a collapsible developer `Diagnostics` panel, and a toggle to the preserved Phase 1 foundation view
- Connected European neoclassical palace vertical slice: **Exterior → Unified Extruded Entrance Stairs → Main Door (fixed open) → Grand Hall → First Gallery (+ East/West Wings) → North Salon & Unified Extruded Bifurcated Internal Staircase**
- Single-source-of-truth structural slabs & walls (`MuseumFloorSystem` / `WALL_SEGMENTS`) eliminating floor z-fighting and wall-to-wall intersections without `polygonOffset` hacks
- Real AABB camera collision clamping, bounded pan target, and collision-safe multi-waypoint preset transitions verified across all 12 ordered preset pairs
- Procedural `CanvasTexture` PBR materials (veined cream marble, ivory ashlar limestone, dark walnut, travertine, lawn, blank archival linen insets) and `RoomEnvironment` IBL via `PMREMGenerator`
- **100 fixed Ground Floor slots** (5 connected zones × 20 each) bound strictly to `GROUND_FLOOR_ID` and `buildFloorSlotIds()`, rendered visibly as archival empty linen frames using `InstancedMesh`
- Reusable deterministic **20-slot Friend Floor template** accepting any valid `FriendFloorId`
- Mobile-first rendering discipline (`frameloop="demand"`, `isSoftwareGl` probe, shared unit geometries, tight shadow frustum, ErrorBoundary with `Retry 3D Preview` + WebGL context-loss/restore cleanup, resource disposal)
- `21` automated unit tests covering Phase 1 domain rules, Phase 2 spatial layouts, and Phase 2.1 floor/stair/wall/camera geometry invariants
- Preserved Phase 1 documentation, strict `.gitignore`, `bun.lock`, and Cloudflare Workers Static Assets (`wrangler.jsonc`)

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

Use **Bun** consistently across local development and Cloudflare builds (`bun.lock` is committed; do not add competing lockfiles).

```bash
bun install        # Install dependencies from bun.lock
bun run dev        # Start local Vite dev server on port 3000
bun run typecheck  # Run TypeScript type checking (tsc --noEmit)
bun run test       # Run Phase 1 domain & Phase 2 spatial layout unit tests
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
│   │   │   └── CameraRig.tsx
│   │   ├── components/
│   │   │   ├── ArchitecturalColumn.tsx
│   │   │   ├── DecorativeTrim.tsx
│   │   │   └── InstancedEmptyFrames.tsx
│   │   ├── layout/
│   │   │   ├── friendFloorLayout.ts
│   │   │   ├── groundFloorLayout.ts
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
│   │   └── PreviewOverlay.tsx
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

This project uses **Cloudflare Workers Static Assets** via `@cloudflare/vite-plugin` and the committed root-level `wrangler.jsonc` — **not** Cloudflare Pages.

- **Build command:** `bun run build`
- **Deploy command:** `bunx wrangler deploy`
- **Required environment variables for Phase 1:** None (do not add a Gemini API key or any private secret to the frontend build).
