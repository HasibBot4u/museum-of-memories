# Phase 2 Verification Checklist — The Museum of Memories

This checklist tracks Phase 2 deliverables honestly. Build, test, and browser stats below are updated after final verification runs.

## Dependencies & Architecture Preservation
- [x] `three@0.188.0`, `@react-three/fiber@9.8.2`, and `@types/three@0.188.0` installed cleanly via Bun (`bun.lock`)
- [x] Zero untrusted lifecycle scripts (`bun pm untrusted`: 0)
- [x] No `@react-three/drei` dependency added; direct `OrbitControls` and `RoomEnvironment` from `three/addons`
- [x] `wrangler.jsonc`, Worker name (`museum-of-memories`), Cloudflare Workers Static Assets, and `.env.example` untouched
- [x] Phase 1 domain model invariants preserved verbatim (`GroundFloorId`, `FriendFloorId`, `FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`)
- [x] Preserved Phase 1 foundation UI reachable via `Foundation Info` toggle

## 3D World Vertical Slice & Spatial Slots
- [x] Exterior classical 6-column portico, pediment, facade wings, forecourt plaza, lawn, and topiary planters
- [x] 8-step entrance stairs meeting portico flush (`y: 0.00 -> 1.20m`)
- [x] Fixed-open dark-walnut double entrance doors (`78°` inward) with transom fanlight
- [x] Double-height Grand Hall with marble floor, burgundy runner, mezzanine balconies, coffered skylight, chandelier, and static `1.72m` scale marker
- [x] Connected First Gallery, West & East Gallery Wings, and double-height North Salon
- [x] Physically connected bifurcated internal staircase (`y: 1.20 -> 4.00 -> 6.80m`) with unobstructed upper mezzanine landings
- [x] Ground Floor `100` fixed slots (5 zones × 20 each) rendered as archival empty linen frames via `InstancedMesh`
- [x] Reusable deterministic `20`-slot Friend Floor template validating `FriendFloorId`
- [x] 4 developer camera presets (`Exterior`, `Grand Hall`, `First Gallery`, `Internal Staircase`) with collapsible bottom bar

## Verification (Updated After Final Run)
- [x] `bun run typecheck` passing (`tsc --noEmit` — 0 errors)
- [x] `bun run test` passing (`14/14` passed — 11 Phase 1 domain tests + 3 Phase 2 spatial layout tests)
- [x] `bun run build` passing (`dist/.assetsignore`, `dist/wrangler.json`, `dist/index.html`, `dist/assets/index-BF4hvgK-.js` 1,594.51 kB / 433.31 kB gzip, `dist/assets/index-Ckj83CGF.css` 20.43 kB / 4.91 kB gzip)
- [x] Headless Chromium desktop (`1440×900`) visual verification across all 4 camera presets (`Exterior`, `Grand Hall`, `First Gallery`, `Internal Staircase`) + `Foundation Info` toggle — 0 console errors (1 upstream `THREE.Clock` deprecation warning from `@react-three/fiber@9.8.2` + `three@0.188.0`)
- [x] Headless Chromium mobile (`390×844`) layout & overflow check (`scrollWidth: 390 === clientWidth: 390`)
- [ ] Physical Android mobile GPU testing (manual checklist required — cannot run in sandbox)

## Measured Rendering Stats (Headless Chromium / SwiftShader)
- Renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` (`isSoftwareGl: true`, DPR capped to `1`, shadows & antialiasing disabled in software WebGL mode)
- `Exterior`: `681` draw calls, `35,171` triangles, `12` textures
- `Grand Hall`: `366` draw calls, `21,576` triangles, `12` textures
- `Internal Staircase`: `162` draw calls, `12,370` triangles, `12` textures
- All `100` Ground Floor empty frames render via `InstancedMesh` (`4` instanced draw calls total)

## Known Limitations
- Container has no `.git` directory; active branch (`phase2-3d-world`) and commit SHA must be confirmed locally/in GitHub.
- Headless Chromium renders via SwiftShader software WebGL (no physical mobile GPU / measured mobile FPS).
- Static stone columns, exterior windows, and staircase steps currently use individual meshes (`681` draw calls on the exterior view); merging/instancing static exterior architecture is an ideal optimization target for Phase 5.
- Upper floor mezzanine landings connect structurally in the North Salon, but Friend Floor rooms are represented as reusable layout templates in Phase 2 (instantiated dynamically in later phases).
