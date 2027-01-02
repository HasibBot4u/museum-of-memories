# Phase 2 / 2.1 / 2.2 Design Specification — 3D Museum World

This document locks the Phase 2 architectural direction and the Phase 2.1 structural stabilization plus Phase 2.2 camera, geometry, diagnostics, and domain hardening choices: coordinate convention, material palette, collision model, spatial slot layout, and mobile-first rendering strategy for **The Museum of Memories**.

## 1. Architectural Concept

European neoclassical heritage palace — symmetrical massing, dressed ivory limestone podium and facades, 6-column portico with triangular pediment, unified extruded 8-step marble entrance stairs, fixed-open double dark-walnut entrance doors, double-height skylit Grand Hall, connected wing galleries, and a unified extruded bifurcated grand internal staircase inside the North Salon.

## 2. Locked Palette (`src/museum3d/materials/palette.ts`)

| Role | Hex | Application |
| --- | --- | --- |
| Ivory Limestone | `#E0D5C1` | Exterior & interior ashlar walls, columns, pediment |
| Light Marble | `#EAE1D0` | Gallery floors, stairs, attic bases, cornices |
| Warm Stone | `#C2B198` | Structural foundation podiums, cheek walls, mezzanine decks |
| Antique Gold | `#B89A61` | Frame fillets, balustrades, skylight bars, chandelier, door hardware |
| Dark Walnut | `#3A261E` | Double entrance doors, wainscot rails, outer picture frames, handrails |
| Deep Burgundy | `#542B36` | Ceremonial axis floor runner & instanced stair carpet treads |
| Blank Linen Inset | `#E7DFD2` | Archival empty mat backing inside every unoccupied frame |
| Slate Roof | `#43454A` | Central pavilion & wing slate roof decks |
| Window Glass | `#9EB2C6` | Glazed exterior windows & entrance fanlight transom |
| Window Backing | `#272D33` | Recessed dark window shadow planes |
| Courtyard Grass | `#6E7A5D` | Horizon landscaped lawn bed (`y = -0.04m`) |
| Topiary Green | `#44523B` | Forecourt planter shrubs |
| Scale Marker | `#6A5B4D` | Static `1.72m` Grand Hall human-scale reference silhouette |
| Sky Horizon | `#CBD6DF` | Clear daylight backdrop & distance fog |

## 3. Coordinate System & Scale (`src/museum3d/layout/museumDimensions.ts`)

- **Scale:** `1 Three.js world unit ≈ 1.0 metre`
- **Handedness:** Right-handed Y-up
- **Origin `(0, 0, 0)`:** Exterior forecourt ground plane centered on the main entrance axis
- **`+Z`:** South / exterior forecourt (visitors approach looking North toward `-Z`)
- **`-Z`:** North / deeper museum interior
- **`+X` / `-X`:** East Wing / West Wing

### Key Elevations
- Landscaped lawn bed top: `y = -0.04m`
- Exterior forecourt ground: `y = 0.00m`
- Structural foundation podium top: `y = 0.96m` (strictly `0.24m` below finished floor)
- Ground Floor finished marble slab: `y = 1.20m` (8 unified steps × `0.15m` riser)
- First Gallery & Wing ceilings: `y = 6.80m`
- Upper mezzanine / Staircase landing: `y = 6.80m` (mid-landing `y = 4.00m`)
- Grand Hall & North Salon ceilings: `y = 12.20m`
- Exterior cornice / parapet: `y = 12.80m` / `14.10m`

## 4. Structural & Hardening Architecture

### 4.1 Single Source of Truth for Slabs and Walls (`museumStructure.ts`, `MuseumFloorSystem.tsx`)
- **Zero floor z-fighting:** Structural foundation podiums terminate at `y = 0.96m`. Adjacent finished marble slabs (`finished-main-floor`, `finished-north-core-floor`, `finished-portico-terrace`) meet flush along `z = -8.35m` and `z = +8.35m` at `y = 1.20m` with zero horizontal overlap. Redundant room-level `<planeGeometry>` floors and material `polygonOffset` hacks are removed.
- **Physical inlays & runner:** The continuous burgundy carpet runner (`FLOOR_RUNNER_SPEC`, `1.6cm` thick, `z = -26.40..7.44m`, terminating flush at the `MainEntrance` dark marble threshold sill), brass edge trims (`1.8cm` thick outside `±1.70m`), Grand Hall medallion ring (`4mm` extruded ring), and wing marble strips (`4mm` thick) use real physical thickness instead of coplanar planes.
- **Zero wall intersections:** `WALL_SEGMENTS` defines exact corner-wrapped non-overlapping boxes shared verbatim by rendering, unit tests, and camera collision. Continuous double-height `core-west-wall` and `core-east-wall` span First Gallery and North Salon (`z = -38.35..-8.35m`), and wing south walls rise continuously to `y = 10.0m` through the blind attic.

### 4.2 Unified Extruded Staircases (`stairGeometry.ts`, `InternalStaircase.tsx`)
- **Exterior stairs:** Single `ExtrudeGeometry` 8-step marble profile (`riser = 0.15m`, `tread = 0.46m`, `y: 0.00 -> 1.20m`, `z: 15.08 -> 11.40m`) meeting the portico terrace flush with outside cheek walls.
- **Internal bifurcated staircase:** Single extruded lower flight (`16 × 0.175m`, `y: 1.20 -> 4.00m`, `z: -26.40 -> -31.84m`) and twin extruded upper return carriages (`16 × 0.175m`, `y: 4.00 -> 6.80m`, `z: -31.84 -> -26.72m`). All `48` burgundy stair carpet treads render in **1 `InstancedMesh` draw call**. Extruded UVs are normalized by `0.25×` to match gallery marble slab veining.
- **Phase 2.2 upper return carriage decision:** The old upper profile started at a `0.28 m` inset while the landing slabs are `0.36 m` (mid) and `0.38 m` (upper) thick, so the soffit did not meet the mid-landing underside and the "parallel" wording was inaccurate. The carriage is now an explicit tapered solid whose soffit is one straight line, `upperStairSoffitY(z) = 3.64 + (6.42 - 3.64) × (z - (-31.84)) / 5.12`, joining the mid-landing underside (`y = 3.64 m` at `z = -31.84 m`) to the upper-landing underside (`y = 6.42 m` at `z = -26.72 m`). Because the two landing thicknesses differ, the soffit slope (`≈ 0.543`) is deliberately not assumed to equal the tread slope (`0.175 / 0.32 = 0.546875`).
- **Geometry validity:** `assertSimpleStairProfile` rejects non-finite vertices, zero-length edges, doubling back, self-intersection, and zero/invalid area before extrusion. After `ExtrudeGeometry` side-cap triangulation, precision-scale earcut slivers (`|cross|² ≤ 1e-12`) are discarded before normals are generated; tests verify unit outward normals, positive volume matching profile area × width, and finite bounds for all three stair bodies.
- **Shared landing thickness constants:** `STAIRCASE_DIMS.midLandingThickness = 0.36` and `upperLandingThickness = 0.38` feed the landing slabs, the tapered soffit, the support piers, and the collision slices, so a future thickness change cannot silently desynchronize them.

### 4.3 Shared Rendered / Collision Geometry (`inspectionGeometry.ts`)
Phase 2.2 centralizes every non-structural piece that both the renderer and camera collision care about. Renderers import the same boxes, dimensions, and helpers that build `MUSEUM_CAMERA_BLOCKERS`, so a mesh cannot drift away from its collision proxy without changing one module.

- **Shared exports:** `ENTRANCE_CHEEKS` and `ENTRANCE_CHEEK_CAPS` (also used to place entry newels), `ENTRANCE_THRESHOLD`, `PORTICO_STRUCTURE`, `CENTRAL_ROOF_STRUCTURE`, `PORTICO_PEDIMENT`, `PORTICO_COLUMN_XS`, `INTERIOR_COLUMN_POSITIONS`, `TOPIARY_PLANTER_POSITIONS`, `entranceDoorLeaf`, `MID_LANDING_PIER_XS` / `MID_LANDING_PIER_Z`, `UPPER_LANDING_SUPPORT_Z`, `STAIR_RAILS`, `INSPECTION_PORTALS`, `portalPieces` / `PortalSurround`, `INSPECTION_STAIRS`, `INSPECTION_PROJECTIONS`, and `FORECOURT_WALKWAY`.
- **Convex colliders with planes:** Each `InspectionSolid` is an `Aabb3` plus optional outward `CollisionPlane` half-spaces (interior is `dot(normal, point) <= offset`, normals unit length). Axis-aligned boxes reuse `boxPlanes`; rotated door leaves, portals, the pediment, sloped stair rails, and every upper stair tread slice get exact planes. The upper stair slices are bounded by the real carriage soffit plane so air below each return stays traversable.
- **Coverage added beyond Phase 2.1:** Entry cheek walls and caps, threshold sill, fanlight, both door jambs and rotated leaves, portal jambs/lintel/frieze/keystone, entrance/landing rails, stair corner piers, mid-landing piers and feet, upper landing supports, mezzanine balcony decks and rails, wing ceilings and roof decks, gallery/salon/Grand Hall ceiling segments, skylight, chandelier and rod, scale marker, portico entablature/cornice/pediment, central roof stack, topiary planters and foliage, interior columns, all 100 Ground Floor frames, and the forecourt walkway.

### 4.4 Camera Collision, Routing & Hybrid Look/Orbit Controls (`cameraCollision.ts`, `cameraControls.ts`, `CameraRig.tsx`)
- **World-space clearance & bounds:** `CAMERA_CLEARANCE = 0.32 m` for the lens, `CAMERA_TARGET_CLEARANCE = 0.06 m` for look/orbit targets, and `CAMERA_SWEEP_SKIN = 0.005 m` applied at blocked sweeps. All distances are in metres; cleared space is the intersection of a solid's half-spaces expanded outward by the clearance, tested via convex segment clipping rather than ideal center-line boxes. `CAMERA_TARGET_BOUNDS` is `x: ±36`, `y: 0.05..20`, `z: -43..50`; `CAMERA_POSITION_BOUNDS` sits strictly inside it at `x: ±34`, `y: 0.35..18`, `z: -41.5..47`, so a safe forward look target or orbit pivot always remains inside the target region.
- **Blocked-point / segment tests:** `isPointBlocked` and `segmentFirstHit` classify hits as `outside`, `boundary`, or `inside`, with the nearest violated face and penetration depth. A blocked origin is reported at `t = 0`; it is never treated as clear. `constrainCameraPosition` sweeps from the previous safe lens position to the desired position, stops before the hit by the sweep skin, and re-validates the result. `clampCameraTarget` performs the same sweep at target clearance inside `CAMERA_TARGET_BOUNDS`, keeping pans inside the connected inspection space and blocking wall and underground targets.
- **Embedded starts:** `recoverPoint` performs a deterministic best-first search over violated face exits (bounded to 96 expansions, with world bounds re-applied) and returns the nearest unblocked point, or `null`. `constrainCameraPosition` and `clampCameraTarget` return that recovered point when the origin was blocked, so callers sweep again from a safe start. Camera height is bounded to `[lawnBedTopY + clearance + skin, 46]`; `getCameraMinFloorY` reports the highest finished floor, landing, stair tread, or walkway top below a given height (excluding elevated slabs that do not close the air beneath them).
- **Room-aware routing & portico hubs:** `buildSafeTransitionPath(fromPos, fromTarget, toPos, toTarget)` validates endpoints, plans lens and target paths independently, and verifies every combined straight segment at its clearance. Routing runs deterministic Dijkstra on a visibility graph: the actual `from`/`to` endpoints plus tested `INSPECTION_HUBS` (forecourt, portico, rooms, portals, wings, roofs, stair landing, mezzanine), where every edge is a collision-free straight segment. The portico back corridor adds **21 clearance-verified hubs** at `z = facadeFrontZ + 1.2 = 9.2 m` for `y ∈ {3.4, 6.5, 9.0}` and column-gap-aligned `x ∈ {-6, -5.2, -3.15, 0, 3.15, 5.2, 6}`; tests assert every hub is safe for both lens and target clearance. If no route exists or an endpoint is unsafe/blocked, it returns `null`; the overlay surfaces `No clear route to that view`.
- **Custom hybrid controller — no `OrbitControls` (`cameraControls.ts`):** `CameraRig` no longer uses Three's `OrbitControls`. The pure controller state is `{ position, yaw, pitch, mode: 'look' | 'orbit', orbit: { pivot, desiredRadius } | null }`; `poseFromFreeState` / `freeStateFromPose` convert between controller state and transition waypoints while preserving lens position and view direction. Both modes share the `LOOK_PITCH_LIMIT = ±1.4 rad` pitch range so toggling never changes direction or snaps pitch.
  - **`Look` (default):** drag rotates in place from the current lens position; because the lens does not move, walls, columns, floors and ceilings can never jam or reject rotation. Forward/back dolly and horizontal strafe sweep through doors, arches and portals but stop before solids, floors and ceilings. `findSafeLookTarget` returns a safe aim point on the exact view ray (up to `LOOK_TARGET_DISTANCE = 3 m`), used only as the transition anchor; rendered direction is always `yaw`/`pitch`. Look ignores zoom.
  - **`Orbit` (explicit toggle):** `setCameraControlMode` preserves lens position, `yaw` and `pitch` exactly. `createOrbitState` places a nearby pivot along the current view ray at `min(DEFAULT_ORBIT_RADIUS = 2.8 m, 0.6 × freeForward)`, clamped to `[ORBIT_ABSOLUTE_MIN_RADIUS = 0.08 m, 2.8 m]`, and starts `desiredRadius` at that pivot distance so the first drag cannot snap outward. `resolveOrbitPosition` clamps the lens ray to position bounds and shortens the radius before walls, columns, frames, floors, ceilings and world bounds.
  - **Smooth orbit radius:** rotation is split into steps of at most `ORBIT_MAX_STEP_RAD = 0.06 rad`. Each step grows the visible radius toward the requested `desiredRadius` by at most `max(0.02 m, radius × 12%)` and pulls in by at most `20%`; if a chord would clip a corner/frame, smaller radii at `{0.92, 0.84, 0.76, 0.68, 0.6}` of the target are tried (never below the pull-in floor). If no safe chord exists, the lens rotates in place at the same position and re-anchors its pivot along the new view ray, so full-circle rotation never jams or teleports. Manual drag recovery passes through intermediate radii rather than snapping. Orbit ignores dolly/strafe.
  - **Zoom & input wiring:** zoom factors `< 1` start from the visible radius (`min(desired, actual)`) so a wall-pulled-in orbit responds immediately; factors `> 1` start from `max(desired, actual)`; `desiredRadius` is clamped to `0.08..7.5 m` and swept against blockers, so wall-limited zoom-out settles safely. `CameraRig` handles one-finger/mouse drag rotation, two-finger pinch (dolly in Look, zoom in Orbit), wheel (dolly in Look, zoom in Orbit, with `ctrl` pinch gain), accessible keyboard input (`Arrow` keys rotate, `W`/`S` move or zoom, `A`/`D` strafe or rotate), pointer capture with safe synthetic-event guards, and `touch-action: none`. Switching modes commits the same position/view direction; any manual input cancels an active transition and re-sweeps from the previous committed pose.
  - **Presets & narrow-screen FOV:** the four developer presets are collision-verified authored compositions with stronger cinematic angles: `Exterior (13, 11.5, 46.5) → (4, 7.2, 8.5) fov 54`; `Grand Hall (11.0, 2.8, 7.2) → (-5.0, 5.8, -4.8) fov 62`; `First Gallery (9, 2.8, -10.5) → (-3.4, 3.0, -21.5) fov 62`; `Internal Staircase (-11.0, 9.2, -24.8) → (3.4, 5.4, -30.8) fov 66`. `effectivePresetFov` applies up to a `+8°` vertical-FOV lift on narrow portrait aspect ratios, capped at `72°`, and falls back to a `1` aspect for invalid values.
- **Exact waypoint arrival & frame-by-frame safety:** `advanceWaypoint` uses a smoothstep ease with zero velocity at both ends and returns the exact destination object at `fraction === 1`; transitions finish only by hitting that exact waypoint. Every animation frame re-validates both position and target through `constrainCameraPosition` / `clampCameraTarget` and refuses to apply a pose that differs by more than `1e-6 m`. Manual input commits only collision-verified states; preset transitions interpolate between verified waypoints and the rendered camera never leaves the inspected path.
- **Software / reduced motion:** software renderers and `prefers-reduced-motion: reduce` use faster (but still verified and eased) waypoint segments; damping is disabled for all renderers so residual input can never fight a transition.
- **Tested:** all 12 ordered preset pairs and 9 arbitrary safe manual origins × 4 preset destinations × both speed modes are simulated frame-by-frame through eased waypoints (no `OrbitControls`); tests assert settled exact endpoints, no frame displaces the rendered camera, and safe transitions are clear along every segment. The camera-control suite separately verifies Look free rotation beside walls/floor/ceiling/bounds, doorway and wall-stop sweeps, orbit pivot placement and pull-in, smooth radius recovery, full-circle orbit safety and re-anchoring, zoom limits, toggle preservation at high pitch and both limits, preset framing projections (16:9, 16:10, 4:3, 9:16, 9:19.5), route coverage including portico poses, and seeded incremental fuzz invariants.

### 4.5 Renderer Diagnostics, Context Lifecycle & Accessibility (`rendererDiagnostics.ts`, `MuseumCanvas.tsx`, `MuseumScene.tsx`, `PreviewOverlay.tsx`)
- **WebGL 2 probe:** `probeWebGl()` requests `webgl2` and reads renderer details through `WEBGL_debug_renderer_info` when available; the temporary probe context is released with `WEBGL_lose_context`. Retry re-probes instead of trusting a stale cached result.
- **Three-state classification:** `classifyRenderer(name, unmasked)` returns `software` for known software renderers (SwiftShader, llvmpipe, softpipe, lavapipe, swrast, basic render driver, WARP), `hardware` only when an unmasked renderer string matches a known GPU family, and `unknown` otherwise. A masked or denied extension is reported as `unknown` — never as hardware. `isSoftwareGl` is true only for confirmed `software`.
- **Context lifecycle:** `RendererLifecycle` attaches `webglcontextlost` (with `preventDefault`) and `webglcontextrestored` listeners to the mounted canvas, reports `active`/`lost` to the app, and removes the listeners on unmount/retry. On loss the canvas becomes `inert` with `frameloop="never"` while the fallback shows `Graphics Context Interrupted`; stale statistics are deleted. On a `webglcontextrestored` event (or a manual retry/remount) the code rebuilds the PMREM environment target and re-enables rendering. `SceneErrorBoundary` logs caught errors and exposes the error fallback.
- **What is and is not demonstrated for recovery:** a unit test with `EventTarget` canvases exercises `webglcontextlost` (including `preventDefault`), `webglcontextrestored`, repeated retry/remount over three canvases, and verifies listeners detach from former canvases with the state sequence `lost → active` per canvas. Retry is the documented manual recovery route because it re-runs the WebGL 2 probe and remounts the canvas. Automatic restoration after a *real* browser GPU context loss has **not** been demonstrated on this device (headless SwiftShader crashed on readback before restoration could be exercised), so it is not claimed as verified behavior.
- **Overlay accessibility:** the Diagnostics button keeps the text label on wide screens and uses an explicit `aria-label="Diagnostics"` at every width; all overlay buttons have at least a 44 px minimum height, and the camera-views collapse control is 44×44 px; the `Look` / `Orbit` toggle exposes `aria-pressed` with mode-specific manual-status copy, gesture hint and keyboard hint; the overlay is `inert` when the fallback is shown; camera status (`ready`, `moving`, `manual`, `blocked`) drives `aria-pressed` and a live route-blocked message.
- **Honest diagnostics:** the collapsible `Developer Diagnostics` panel reports live context state, renderer mode (`Hardware GPU confirmed`, `Software renderer confirmed`, `Renderer type unknown`, or `Pending`), draw calls, triangles, geometries, textures, Ground Floor slots (`100`), and the renderer string, with an explicit "not measured Android FPS" disclaimer.

### 4.6 Domain Boundary Hardening (`museumFoundation.ts`, `tsconfig.json`)
- Runtime guards use `unknown`/`typeof` checks for boxed or non-string values; `getFixedSlotCountForFloor` and `buildFloorSlotIds` reject unknown floor kinds instead of defaulting to 20 slots.
- `assertValidFloorIdentityRecord` rejects inherited `friendId` properties (`'friendId' in candidate`) and explicit `friendId: undefined`; `exactOptionalPropertyTypes` is enabled so TypeScript agrees at compile time.
- Friend floor display order must be a safe positive integer (`Number.isSafeInteger`). `createFriendFloorId()` / `createFriendId()` regenerate UUID-derived opaque tokens until they contain at least one letter, satisfying the same validator used for supplied tokens.
- `reorderFloorDisplay` returns `ReorderedFloorIdentity<T>` (`Omit<T, 'displayOrder'> & { readonly displayOrder: number }` for Friend floors), so a record inferred with `displayOrder: 1 as const` is no longer typed as `1` after reordering to `2`.

### 4.7 Balustrade Lifecycle & Geometry Sharing
- `BalustradeRun` uses primitive coordinate dependencies (`[sx, sy, sz, ex, ey, ez]`) and disposes `balusterGeo` only on height change or unmount (never on transform-matrix updates). All stair/landing rails now come from `STAIR_RAILS`, shared with collision.
- `ExteriorWindowBay`, topiary planters, wing trims, and side pilasters share one memoized unit `BoxGeometry`, reducing total GPU geometries.

### 4.8 Structural Intersections vs. Intentional Architectural Overlays
`findWallOverlaps(WALL_SEGMENTS)` returning an empty array proves only that the **structural wall boxes** do not intersect; it is not used to claim that every rendered decoration is intersection-free. Rendered geometry falls into three explicitly classified groups:

1. **Structural elements — must not unintentionally intersect:** `WALL_SEGMENTS`, floor foundation podiums, finished marble slabs, stair bodies, landings, and ceiling/roof decks. Tests assert zero volumetric wall overlap with corner-exact junctions, `0.24 m` foundation-to-finish separation with zero coplanar overlap, flush floor seams, and design-accurate stair/landing alignment. Camera collision uses the same shared dimensions and `WALL_SEGMENTS`.
2. **Intentional architectural overlays — documented contact relationships:**
   - **Portal surrounds (`portalPieces`):** jambs and lintel are generated around `INSPECTION_PORTALS` openings, straddle the wall thickness, extend downward to the portal floor line, and leave the center opening exactly `portal.width` clear. A test asserts opening width, floor seating, wall backing, and lintel height.
   - **Entrance threshold sill (`ENTRANCE_THRESHOLD`):** seats at `minY = ELEVATIONS.groundFloorY` and its inner edge is flush with the carpet runner's outer edge (`FLOOR_RUNNER_SPEC.maxZ`), asserted by the portal/trim test.
   - **Empty frames (`GROUND_FLOOR_SLOT_LAYOUT`, `InstancedEmptyFrames`):** placed with `FRAME_DIMS.wallStandOff` from the wall face using the shared slot layout; the portal/trim test verifies both lateral edges of each frame's seating position lie within its supporting wall segment at every slot. The frame collision boxes are derived from the same slot layout.
   - **Floor inlays and stair carpet:** runner (`1.6 cm` thick), brass trims (`1.8 cm`), medallion ring (`4 mm`), wing marble strips (`4 mm`), and instanced carpet treads sit physically on top of finished slabs rather than sharing a plane.
   - **Columns, balustrades, and stringer/newel elements:** base and handrail overlaps are intentional seating/connection joints; rails come from `STAIR_RAILS`, shared with collision.
3. **Accidental visual intersections:** solid geometry intruding into occupied walking or camera space. These are prevented or represented by the shared convex collision proxies in `inspectionGeometry.ts` and exercised by the camera, doorway, stair-approach, portal, and target-boundary tests; full visual inspection on a working GPU remains outstanding (see §7).

Lighting, textures, and decorative meshes that create transient shadow contact are not treated as structural intersections.

## 5. Connected Vertical Slice

```text
Exterior Forecourt (y=0.00, z=+15.08..+33.50)
  -> Unified 8-step Entrance Stairs (z=+15.08..+11.40, y=0.00..1.20)
  -> Portico & Fixed-Open Main Doors (z=+8.0, 78° inward)
  -> Grand Hall (24×16m, z=-8..+8, y=1.20..12.20)
     -> West Gallery Wing (14×16m, x=-26..-12)
     -> East Gallery Wing (14×16m, x=+12..+26)
     -> First Gallery (24×16m, z=-24..-8, y=1.20..6.80)
        -> North Staircase Salon (24×14m, z=-38..-24, y=1.20..12.20)
           -> Unified Lower Flight (16 steps, y=1.20..4.00)
           -> Broad Mid-Landing (y=4.00, underside y=3.64)
           -> Twin Unified Upper Return Flights (16 steps, y=4.00..6.80, underside 3.64→6.42)
           -> Upper Mezzanine Landings (y=6.80, underside y=6.42)
```

A subtle static `1.72m` human-scale architectural reference marker sits slightly off-axis in the Grand Hall to validate architectural proportions (no animation or character controller).

## 6. Fixed Spatial Slot Mapping

- **Ground Floor (`GROUND_FLOOR_ID`, `100` slots):** 5 connected gallery zones × 20 slots each (`grand-hall`, `first-gallery`, `west-gallery`, `east-gallery`, `north-salon`), bound directly to `buildFloorSlotIds(GROUND_FLOOR_ID, 'group-ground')`.
- **Friend Floor Template (`buildFriendFloorLayout`, `20` slots):** Pure deterministic function accepting any valid `FriendFloorId` (`6` north, `5` west, `5` east, `4` south flanking doorway). Never collapses `FriendId` into `FloorId` or derives identity from display order.
- **Empty State Rendering:** All 100 Ground Floor slots render via `InstancedEmptyFrames` using 4 `InstancedMesh` layers (walnut outer frame, antique-gold inner fillet, blank linen mat, unlabelled brass plaque). Each frame has a matching `frame:<slotId>` collision box derived from the same layout.

## 7. Materials, Diagnostics & Mobile-First Strategy

- **Zero external texture dependencies:** All veined marble, ashlar limestone, dark walnut, linen, travertine, and lawn textures are procedurally generated `<canvas>` `CanvasTexture`s (`SRGBColorSpace` for albedo maps, linear for roughness/bump).
- **Environment Lighting:** Procedural `RoomEnvironment` baked via `PMREMGenerator` and rebuilt after context restoration.
- **Software WebGL Handling:** confirmed software renderers disable antialiasing and shadow maps and cap DPR to `1`; hardware-confirmed or unknown renderers keep the higher-quality path only where appropriate. All renderers use the collision-guarded camera rig; software/reduced-motion transitions use the fast eased profile.
- **Demand Rendering:** `<Canvas frameloop="demand">` renders only on interaction, preset transitions, resize, or context restoration; a single priority render pass in `MuseumScene` owns the explicit draw and stats capture.
- **Diagnostics & Recovery:** see §4.5. The headless SwiftShader environment available during Phase 2.2 could render a first frame but crashed on screenshot readback; see `README.md` and `docs/PHASE2_CHECKLIST.md` for the exact browser-capture limitations.

## 8. Explicitly Deferred to Phase 3+

Story Mode, scroll-driven camera/timeline, Free Mode, virtual joystick, character rig/animations/collision, bidirectional mode transitions, fullscreen media viewer, Story reset, Admin Panel, Supabase, Google Drive, OAuth, uploads, and PWA.
