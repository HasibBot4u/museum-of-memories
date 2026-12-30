# Phase 2 & 2.1 Verification Checklist — The Museum of Memories

This checklist tracks Phase 2 and Phase 2.1 stabilization deliverables honestly. Build, test, and browser stats below reflect verified final runs.

## Phase 2.1 Critical Stabilization Fixes
- [x] **Floor z-fighting eliminated:** Structural foundation podiums lowered to `maxY = 0.96m`; finished marble slabs sit cleanly at `maxY = 1.20m` with zero coplanar overlap; redundant room-level `<planeGeometry>` floors and material `polygonOffset` hacks removed (`MuseumFloorSystem.tsx`)
- [x] **Unified extruded exterior stairs:** Single 8-step marble `ExtrudeGeometry` (`riser = 0.15m`, `tread = 0.46m`, `z: 15.08 -> 11.40m`, `y: 0.00 -> 1.20m`) meeting portico terrace flush with outside cheek walls
- [x] **Unified extruded internal staircase:** Continuous 16-step lower flight (`1.20 -> 4.00m`), twin 16-step upper return carriages (`4.00 -> 6.80m`, `0.28m` sloped waist soffit), normalized marble UV scale (`0.25×`), and all `48` burgundy stair carpet treads rendered in **1 `InstancedMesh` draw call**
- [x] **Single source of truth walls (`WALL_SEGMENTS`):** Zero volumetric wall overlaps; continuous double-height core outer walls (`z: -38.35..-8.35m`) and wing south walls rising cleanly to `y = 10.0m`
- [x] **Camera collision & waypoint transitions:** Solid AABB blockers for walls (leaving all portals/archways open), columns, stair solid core, landings, and wing ceilings; floor clearance clamp; bounded pan target; collision-safe multi-waypoint preset transitions verified across all `12` ordered preset pairs (`4 × 3`); `Exterior` target shifted to `(0, 5.4, 12.2)` so the hero vantage clears the facade and portico columns
- [x] **`BalustradeRun` geometry lifecycle fixed:** Primitive coordinate dependencies and disposal restricted to height change or unmount
- [x] **Geometry sharing optimization:** Shared unit `BoxGeometry` across exterior windows, topiary planters, wing trims, and side pilasters; disabled shadow casting on tiny column necking fillets
- [x] **Developer diagnostics & error recovery:** Collapsible `Diagnostics` panel (collapsed by default, no `backdrop-filter`) showing renderer, mode, draw calls, triangles, geometries, textures, Ground Floor slots (`100`), context state, and honest disclaimer; proper `webglcontextlost`/`webglcontextrestored` cleanup; `componentDidCatch` logging; `Retry 3D Preview` button

## Dependencies & Architecture Preservation
- [x] `three@0.188.0`, `@react-three/fiber@9.8.2`, and `@types/three@0.188.0` installed cleanly via Bun (`bun.lock`)
- [x] Zero untrusted lifecycle scripts; no `@react-three/drei` added
- [x] `wrangler.jsonc`, Worker name (`museum-of-memories`), Cloudflare Workers Static Assets, and `.env.example` untouched
- [x] Phase 1 domain model invariants preserved verbatim (`GroundFloorId`, `FriendFloorId`, `FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`)
- [x] Preserved Phase 1 foundation UI reachable via `Foundation Info` toggle

## Verification (Phase 2.1 Final Run)
- [x] `bun run typecheck` passing (`tsc --noEmit` — 0 errors)
- [x] `bun run test` passing (**`21/21` passed** — 11 Phase 1 domain tests + 3 Phase 2 spatial layout tests + 7 Phase 2.1 floor/stair/wall/camera geometry tests)
- [x] `bun run build` passing (`dist/.assetsignore`, `dist/wrangler.json`, `dist/index.html`, `dist/assets/index-CmGHfNWb.js` `1,606.13 kB` / `437.34 kB` gzip, `dist/assets/index-SxG-zX8b.css` `22.21 kB` / `5.21 kB` gzip)
- [x] Headless Chromium desktop (`1440×900`) visual verification across all 4 presets (`Exterior`, `Grand Hall`, `First Gallery`, `Internal Staircase`) + open `Diagnostics` panel — `0` console errors (`1` upstream `THREE.Clock` deprecation warning from `@react-three/fiber@9.8.2` + `three@0.188.0`)
- [x] Headless Chromium mobile (`390×844`) layout & overflow check (`scrollWidth: 390 === clientWidth: 390`)
- [ ] Physical Android mobile GPU testing (manual checklist required — cannot run in sandbox)

## Measured Rendering Stats — Before vs After (Headless Chromium / SwiftShader)
Renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` (`isSoftwareGl: true`, DPR capped to `1`, shadows & antialiasing disabled in software WebGL mode).

| Preset | Phase 2 Calls | Phase 2.1 Calls | Δ Calls | Phase 2 Geometries | Phase 2.1 Geometries | Δ Geometries | Phase 2 Triangles | Phase 2.1 Triangles | Textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | `681` | **`567`** | **-16.7%** | `683` | **`463`** | **-32.2%** | `35,171` | `35,653` | `12` |
| Grand Hall | `366` | **`273`** | **-25.4%** | `681` | **`463`** | **-32.0%** | `21,576` | `22,224` | `12` |
| Internal Staircase | `162` | **`102`** | **-37.0%** | `687` | **`463`** | **-32.6%** | `12,370` | `12,612` | `12` |

## Known Limitations
- Container `/app/applet` has no `.git` directory; active branch (`phase2-visual-fix`) and commit SHA (`33f872c`) could not be verified inside this sandbox and must be confirmed locally / on GitHub before merging.
- Headless Chromium renders via SwiftShader software WebGL (no physical mobile GPU or measured Android FPS).
- Upper floor mezzanine landings connect structurally in the North Salon, while Friend Floor rooms remain reusable layout templates until later phases.
- Static columns, balustrades, and wall segments can be further merged/instanced during Phase 5 mobile optimization if real Android profiling requires it.
