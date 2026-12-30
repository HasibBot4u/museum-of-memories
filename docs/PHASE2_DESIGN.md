# Phase 2 / 2.1 Design Specification — 3D Museum World

This document locks the Phase 2 architectural direction and Phase 2.1 structural stabilization choices, coordinate convention, material palette, camera collision system, spatial slot layout, and mobile-first rendering strategy for **The Museum of Memories**.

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

## 4. Phase 2.1 Structural Stabilization Architecture

### Single Source of Truth (`src/museum3d/layout/museumStructure.ts` & `MuseumFloorSystem.tsx`)
- **Zero floor z-fighting:** Structural foundation podiums terminate at `y = 0.96m`. Adjacent finished marble slabs (`finished-main-floor`, `finished-north-core-floor`, `finished-portico-terrace`) meet flush along `z = -8.35m` and `z = +8.35m` at `y = 1.20m` with zero horizontal overlap. Redundant room-level `<planeGeometry>` floors and material `polygonOffset` hacks are removed.
- **Physical inlays & runner:** The continuous burgundy carpet runner (`FLOOR_RUNNER_SPEC`, `1.6cm` thick, `z = -26.40..7.44m`, terminating flush at the `MainEntrance` dark marble threshold sill), brass edge trims (`1.8cm` thick outside `±1.70m`), Grand Hall medallion ring (`4mm` extruded ring), and wing marble strips (`4mm` thick) use real physical thickness instead of coplanar planes.
- **Zero wall intersections:** `WALL_SEGMENTS` defines exact corner-wrapped non-overlapping boxes shared verbatim by rendering, unit tests, and camera collision. Continuous double-height `core-west-wall` and `core-east-wall` span First Gallery and North Salon (`z = -38.35..-8.35m`), and wing south walls rise continuously to `y = 10.0m` through the blind attic.

### Unified Extruded Staircases (`src/museum3d/layout/stairGeometry.ts`)
- **Exterior stairs:** Single `ExtrudeGeometry` 8-step marble profile (`riser = 0.15m`, `tread = 0.46m`, `y: 0.00 -> 1.20m`, `z: 15.08 -> 11.40m`) meeting the portico terrace flush with outside cheek walls.
- **Internal bifurcated staircase:** Single extruded lower flight (`16 × 0.175m`, `y: 1.20 -> 4.00m`, `z: -26.40 -> -31.84m`) and twin extruded upper return carriages (`16 × 0.175m`, `y: 4.00 -> 6.80m`, `z: -31.84 -> -26.72m`) with sloped soffits (`0.28m` waist). All `48` burgundy stair carpet treads render in **1 `InstancedMesh` draw call**. Extruded UVs are normalized by `0.25×` to match gallery marble slab veining.

### Camera Collision & Safe Transitions (`src/museum3d/camera/cameraCollision.ts` & `CameraRig.tsx`)
- Ray-AABB slab collision (`segmentFirstHit`) derived directly from `WALL_SEGMENTS` (leaving all doorways and archways open), portico & interior columns, lower stair solid core, landings, and single-height wing ceilings.
- `clampCameraTarget` keeps OrbitControls panning inside `CAMERA_TARGET_BOUNDS`; `constrainCameraPosition` keeps the lens above floor clearance and outside solid walls/columns.
- `buildSafeTransitionPath` routes preset-to-preset transitions through open ceremonial `CORRIDOR_HUBS` whenever a straight line crosses architecture, verified across all `12` ordered preset pairs (`4 × 3`). Live user drag cancels queued waypoints immediately.

### Balustrade Lifecycle & Geometry Sharing
- `BalustradeRun` uses primitive coordinate dependencies (`[sx, sy, sz, ex, ey, ez]`) and disposes `balusterGeo` only on height change or unmount (never on transform-matrix updates).
- `ExteriorWindowBay`, topiary planters, wing trims, and side pilasters share one memoized unit `BoxGeometry`, cutting total GPU geometries by `~32%`.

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
           -> Broad Mid-Landing (y=4.00)
           -> Twin Unified Upper Return Flights (16 steps, y=4.00..6.80)
           -> Upper Mezzanine Landings (y=6.80)
```

A subtle static `1.72m` human-scale architectural reference marker sits slightly off-axis in the Grand Hall to validate architectural proportions (no animation or character controller).

## 6. Fixed Spatial Slot Mapping

- **Ground Floor (`GROUND_FLOOR_ID`, `100` slots):** 5 connected gallery zones × 20 slots each (`grand-hall`, `first-gallery`, `west-gallery`, `east-gallery`, `north-salon`), bound directly to `buildFloorSlotIds(GROUND_FLOOR_ID, 'group-ground')`.
- **Friend Floor Template (`buildFriendFloorLayout`, `20` slots):** Pure deterministic function accepting any valid `FriendFloorId` (`6` north, `5` west, `5` east, `4` south flanking doorway). Never collapses `FriendId` into `FloorId` or derives identity from display order.
- **Empty State Rendering:** All 100 Ground Floor slots render via `InstancedEmptyFrames` using 4 `InstancedMesh` layers (walnut outer frame, antique-gold inner fillet, blank linen mat, unlabelled brass plaque).

## 7. Materials, Diagnostics & Mobile-First Strategy

- **Zero external texture dependencies:** All veined marble, ashlar limestone, dark walnut, linen, travertine, and lawn textures are procedurally generated `<canvas>` `CanvasTexture`s (`SRGBColorSpace` for albedo maps, linear for roughness/bump).
- **Environment Lighting:** Procedural `RoomEnvironment` baked via `PMREMGenerator`.
- **Software WebGL Handling:** `probeWebGl()` detects SwiftShader/llvmpipe renderers via `WEBGL_debug_renderer_info` and disables antialiasing, shadow maps, and OrbitControls damping while capping DPR to `1`.
- **Demand Rendering:** `<Canvas frameloop="demand">` renders only on interaction, preset transitions, or resize.
- **Diagnostics & Recovery:** Collapsible developer `Diagnostics` panel (collapsed by default, no `backdrop-filter`) reports renderer info, software/hardware mode, draw calls, triangles, geometries, textures, Ground Floor slots (`100`), and WebGL context state with an explicit non-Android-FPS disclaimer. `MuseumCanvas` cleans up `webglcontextlost`/`webglcontextrestored` listeners on unmount/remount, logs caught errors in `componentDidCatch`, and exposes a `Retry 3D Preview` button.

## 8. Explicitly Deferred to Phase 3+

Story Mode, scroll-driven camera/timeline, Free Mode, virtual joystick, character rig/animations/collision, bidirectional mode transitions, fullscreen media viewer, Story reset, Admin Panel, Supabase, Google Drive, OAuth, uploads, and PWA.
