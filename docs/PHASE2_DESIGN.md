# Phase 2 Design Specification — 3D Museum World

This document locks the Phase 2 architectural direction, coordinate convention, material palette, spatial slot layout, and mobile-first rendering choices for **The Museum of Memories**.

## 1. Architectural Concept

European neoclassical heritage palace — symmetrical massing, dressed ivory limestone podium and facades, 6-column portico with triangular pediment, wide marble entrance steps, fixed-open double dark-walnut entrance doors, double-height skylit Grand Hall, connected wing galleries, and a bifurcated grand internal staircase inside the North Salon.

## 2. Locked Palette (`src/museum3d/materials/palette.ts`)

| Role | Hex | Application |
| --- | --- | --- |
| Ivory Limestone | `#E8DFCF` | Exterior & interior ashlar walls, columns, pediment |
| Light Marble | `#F2EBDD` | Gallery floors, stairs, attic bases, cornices |
| Warm Stone | `#CFC1AD` | Podium, cheek walls, structural stringers, mezzanine decks |
| Antique Gold | `#B89A61` | Frame fillets, balustrades, skylight bars, chandelier, door hardware |
| Dark Walnut | `#3A261E` | Double entrance doors, wainscot rails, outer picture frames, handrails |
| Deep Burgundy | `#542B36` | Ceremonial axis floor runner & stair runner |
| Blank Linen Inset | `#EDE7DC` | Archival empty mat backing inside every unoccupied frame |

## 3. Coordinate System & Scale (`src/museum3d/layout/museumDimensions.ts`)

- **Scale:** `1 Three.js world unit ≈ 1.0 metre`
- **Handedness:** Right-handed Y-up
- **Origin `(0, 0, 0)`:** Exterior ground plane centered on the main entrance axis
- **`+Z`:** South / exterior forecourt (visitors approach looking North toward `-Z`)
- **`-Z`:** North / deeper museum interior
- **`+X` / `-X`:** East Wing / West Wing

### Key Elevations
- Exterior forecourt ground: `y = 0.00m`
- Ground Floor finished slab: `y = 1.20m` (8 steps × `0.15m` riser)
- First Gallery & Wing ceilings: `y = 6.80m`
- Upper mezzanine / Staircase landing: `y = 6.80m` (mid-landing `y = 4.00m`)
- Grand Hall & North Salon ceilings: `y = 12.20m`
- Exterior cornice / parapet: `y = 12.80m` / `14.10m`

## 4. Connected Vertical Slice

```text
Exterior Forecourt (y=0.00, z=+15.08..+33.0)
  -> 8-step Entrance Stairs (z=+15.08..+11.40, y=0.00..1.20)
  -> Portico & Fixed-Open Main Doors (z=+8.0, 78° inward)
  -> Grand Hall (24×16m, z=-8..+8, y=1.20..12.20)
     -> West Gallery Wing (14×16m, x=-26..-12)
     -> East Gallery Wing (14×16m, x=+12..+26)
     -> First Gallery (24×16m, z=-24..-8, y=1.20..6.80)
        -> North Staircase Salon (24×14m, z=-38..-24, y=1.20..12.20)
           -> Lower Flight (16 steps, y=1.20..4.00)
           -> Broad Mid-Landing (y=4.00)
           -> Twin Upper Return Flights (16 steps, y=4.00..6.80)
           -> Upper Mezzanine Landings (y=6.80)
```

A subtle static `1.72m` human-scale architectural reference marker sits slightly off-axis in the Grand Hall to validate architectural proportions (no animation or character controller).

## 5. Fixed Spatial Slot Mapping

- **Ground Floor (`GROUND_FLOOR_ID`, `100` slots):** 5 connected gallery zones × 20 slots each (`grand-hall`, `first-gallery`, `west-gallery`, `east-gallery`, `north-salon`), bound directly to `buildFloorSlotIds(GROUND_FLOOR_ID, 'group-ground')`.
- **Friend Floor Template (`buildFriendFloorLayout`, `20` slots):** Pure deterministic function accepting any valid `FriendFloorId` (`6` north, `5` west, `5` east, `4` south flanking doorway). Never collapses `FriendId` into `FloorId` or derives identity from display order.
- **Empty State Rendering:** All 100 Ground Floor slots render via `InstancedEmptyFrames` using 4 `InstancedMesh` layers (walnut outer frame, antique-gold inner fillet, blank linen mat, unlabelled brass plaque). Zero fake photos or placeholder icons.

## 6. Materials, Lighting & Mobile-First Strategy

- **Zero external texture dependencies:** All veined marble, ashlar limestone, dark walnut, linen, travertine, and lawn textures are procedurally generated `<canvas>` `CanvasTexture`s (`SRGBColorSpace` for albedo maps, linear for roughness/bump).
- **Environment Lighting:** Procedural `RoomEnvironment` baked via `PMREMGenerator` so antique brass and honed marble reflect softly with zero network fetches.
- **Direct Lighting:** One shadow-casting warm sunlight `DirectionalLight` (enabled on GPU, `1024×1024`, tight frustum), hemisphere sky/ground bounce, subtle rear rim directional light, and 5 unshadowed warm interior `PointLight`s.
- **Software WebGL Handling:** `probeWebGl()` detects SwiftShader/llvmpipe renderers via `WEBGL_debug_renderer_info` and disables antialiasing, shadow maps, and OrbitControls damping while capping DPR to `1`.
- **Demand Rendering:** `<Canvas frameloop="demand">` renders only on camera interaction, preset transitions, or resize.
- **Resource Safety:** All procedural geometries, textures, materials, PMREM targets, and `OrbitControls` listeners are disposed on unmount. WebGL context loss and React errors fall back cleanly to the Phase 1 foundation view.
- **Overlay Discipline:** Solid high-contrast heritage plaques with **no CSS `backdrop-filter`** over the WebGL canvas, collapsible bottom camera bar, and touch targets `≥ 44px`.

## 7. Explicitly Deferred to Phase 3+

Story Mode, scroll-driven camera/timeline, Free Mode, virtual joystick, character rig/animations/collision, bidirectional mode transitions, fullscreen media viewer, Story reset, Admin Panel, Supabase, Google Drive, OAuth, uploads, and PWA.
