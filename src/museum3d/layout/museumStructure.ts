import {
  ELEVATIONS,
  EXTERIOR_DIMS,
  FIRST_GALLERY_DIMS,
  FLOOR_SLAB_THICKNESS,
  GRAND_HALL_DIMS,
  NORTH_SALON_DIMS,
  STAIRCASE_DIMS,
  WALL_THICKNESS,
  WING_GALLERY_DIMS,
} from './museumDimensions';

/**
 * Axis-aligned bounding box shared by structural rendering, wall-join tests,
 * and camera collision protection.
 */
export interface Aabb3 {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface StructuralFloorSlab extends Aabb3 {
  readonly surface: 'lightMarble' | 'warmStone' | 'forecourtTravertine' | 'courtyardLawn';
  readonly role: 'foundation' | 'finished-floor' | 'exterior-ground' | 'landing';
}

export interface WallSegment extends Aabb3 {
  readonly group: 'exterior' | 'grand-hall' | 'first-gallery' | 'west-wing' | 'east-wing' | 'north-salon' | 'core';
  readonly material: 'ivoryLimestone';
  readonly castShadow: boolean;
}

export function aabbCenterAndSize(box: Aabb3): {
  position: [number, number, number];
  size: [number, number, number];
} {
  return {
    position: [
      (box.minX + box.maxX) / 2,
      (box.minY + box.maxY) / 2,
      (box.minZ + box.maxZ) / 2,
    ],
    size: [
      box.maxX - box.minX,
      box.maxY - box.minY,
      box.maxZ - box.minZ,
    ],
  };
}

/**
 * Checks whether two AABBs overlap strictly in all three dimensions.
 * Shared touching boundaries within `eps` are allowed.
 */
export function doBoxesOverlap(a: Aabb3, b: Aabb3, eps = 1e-4): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minY < b.maxY - eps &&
    a.maxY > b.minY + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

/**
 * Detects any pair of slabs whose top Y surfaces are coplanar (within yEps)
 * AND overlap horizontally in X/Z — the exact cause of floor z-fighting.
 */
export function findCoplanarFloorOverlaps(
  slabs: readonly StructuralFloorSlab[],
  yEps = 0.005,
  xzEps = 1e-4
): Array<{ a: string; b: string }> {
  const conflicts: Array<{ a: string; b: string }> = [];
  for (let i = 0; i < slabs.length; i++) {
    for (let j = i + 1; j < slabs.length; j++) {
      const a = slabs[i];
      const b = slabs[j];
      if (Math.abs(a.maxY - b.maxY) > yEps) continue;
      const overlapX = a.minX < b.maxX - xzEps && a.maxX > b.minX + xzEps;
      const overlapZ = a.minZ < b.maxZ - xzEps && a.maxZ > b.minZ + xzEps;
      if (overlapX && overlapZ) {
        conflicts.push({ a: a.id, b: b.id });
      }
    }
  }
  return conflicts;
}

/**
 * Detects any pair of solid walls that intersect volumetrically beyond touching edges.
 */
export function findWallOverlaps(
  walls: readonly WallSegment[],
  eps = 1e-4
): Array<{ a: string; b: string }> {
  const conflicts: Array<{ a: string; b: string }> = [];
  for (let i = 0; i < walls.length; i++) {
    for (let j = i + 1; j < walls.length; j++) {
      if (doBoxesOverlap(walls[i], walls[j], eps)) {
        conflicts.push({ a: walls[i].id, b: walls[j].id });
      }
    }
  }
  return conflicts;
}

const HALF_W = WALL_THICKNESS / 2; // 0.35
const FOUNDATION_TOP = ELEVATIONS.structuralFoundationTopY; // 0.96
const FLOOR_TOP = ELEVATIONS.groundFloorY; // 1.20
const GALLERY_CEIL = ELEVATIONS.galleryCeilingY; // 6.80
const GRAND_CEIL = ELEVATIONS.grandCeilingY; // 12.20

/**
 * Structural foundation podiums sit strictly BELOW finishedFloorY (maxY = 0.96m),
 * so no structural block can ever compete with the finished marble floor plane (y = 1.20m).
 *
 * Finished marble slabs are adjacent and non-overlapping:
 * - Main Building Slab: West Wing + Grand Hall + East Wing (x: -26.35..26.35, z: -8.35..8.35)
 * - North Core Slab: First Gallery + North Salon (x: -12.35..12.35, z: -38.35..-8.35)
 * - Portico Terrace Slab: front extension meeting Main Slab flush at z = +8.35 and stairs at z = +11.40
 */
export const FOUNDATION_PODIUM_SLABS: readonly StructuralFloorSlab[] = Object.freeze([
  {
    id: 'foundation-main-wing',
    role: 'foundation',
    surface: 'warmStone',
    minX: -26.4,
    maxX: 26.4,
    minY: 0,
    maxY: FOUNDATION_TOP,
    minZ: -8.4,
    maxZ: 8.4,
  },
  {
    id: 'foundation-north-core',
    role: 'foundation',
    surface: 'warmStone',
    minX: -12.4,
    maxX: 12.4,
    minY: 0,
    maxY: FOUNDATION_TOP,
    minZ: -38.4,
    maxZ: -8.4,
  },
  {
    id: 'foundation-portico',
    role: 'foundation',
    surface: 'warmStone',
    minX: -EXTERIOR_DIMS.porticoWidth / 2 - 0.4,
    maxX: EXTERIOR_DIMS.porticoWidth / 2 + 0.4,
    minY: 0,
    maxY: FOUNDATION_TOP,
    minZ: 8.4,
    maxZ: EXTERIOR_DIMS.porticoFrontZ,
  },
]);

export const FINISHED_FLOOR_SLABS: readonly StructuralFloorSlab[] = Object.freeze([
  {
    id: 'finished-main-floor',
    role: 'finished-floor',
    surface: 'lightMarble',
    minX: WING_GALLERY_DIMS.westMinX - HALF_W,
    maxX: WING_GALLERY_DIMS.eastMaxX + HALF_W,
    minY: FLOOR_TOP - FLOOR_SLAB_THICKNESS,
    maxY: FLOOR_TOP,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },
  {
    id: 'finished-north-core-floor',
    role: 'finished-floor',
    surface: 'lightMarble',
    minX: FIRST_GALLERY_DIMS.minX - HALF_W,
    maxX: FIRST_GALLERY_DIMS.maxX + HALF_W,
    minY: FLOOR_TOP - FLOOR_SLAB_THICKNESS,
    maxY: FLOOR_TOP,
    minZ: NORTH_SALON_DIMS.minZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.minZ - HALF_W, // Meets main slab precisely at z = -8.35
  },
  {
    id: 'finished-portico-terrace',
    role: 'finished-floor',
    surface: 'lightMarble',
    minX: -EXTERIOR_DIMS.porticoWidth / 2 - 0.4,
    maxX: EXTERIOR_DIMS.porticoWidth / 2 + 0.4,
    minY: FLOOR_TOP - FLOOR_SLAB_THICKNESS,
    maxY: FLOOR_TOP,
    minZ: GRAND_HALL_DIMS.maxZ + HALF_W, // Meets main slab precisely at z = +8.35
    maxZ: EXTERIOR_DIMS.porticoFrontZ, // Meets entrance stairs precisely at z = +11.40
  },
]);

/**
 * Exterior landscaped grounds with deliberate vertical step separation
 * (lawn bed at -0.04m, travertine plaza at 0.00m) so no coplanar overlap exists.
 */
export const EXTERIOR_GROUND_SLABS: readonly StructuralFloorSlab[] = Object.freeze([
  {
    id: 'exterior-lawn',
    role: 'exterior-ground',
    surface: 'courtyardLawn',
    minX: -120,
    maxX: 120,
    minY: -0.24,
    maxY: ELEVATIONS.lawnBedTopY, // -0.04m
    minZ: -118,
    maxZ: 102,
  },
  {
    id: 'exterior-forecourt-plaza',
    role: 'exterior-ground',
    surface: 'forecourtTravertine',
    minX: -31,
    maxX: 31,
    minY: ELEVATIONS.lawnBedTopY,
    maxY: ELEVATIONS.exteriorGroundY, // 0.00m exact match to entrance stair base
    minZ: 8.4,
    maxZ: 33.5,
  },
]);

/**
 * Upper staircase landing slabs tracked for coplanar floor testing.
 */
export const STAIR_LANDING_SLABS: readonly StructuralFloorSlab[] = Object.freeze([
  {
    id: 'stair-mid-landing',
    role: 'landing',
    surface: 'lightMarble',
    minX: -STAIRCASE_DIMS.midLandingHalfWidth,
    maxX: STAIRCASE_DIMS.midLandingHalfWidth,
    minY: STAIRCASE_DIMS.midLandingY - STAIRCASE_DIMS.midLandingThickness,
    maxY: STAIRCASE_DIMS.midLandingY, // 4.00m exact match to lower step 16 top
    minZ: STAIRCASE_DIMS.midLandingMinZ,
    maxZ: STAIRCASE_DIMS.midLandingMaxZ, // -31.84m exact match to lower flight & upper flight start
  },
  {
    id: 'stair-upper-landing-west',
    role: 'landing',
    surface: 'lightMarble',
    minX: -(NORTH_SALON_DIMS.maxX - HALF_W), // -11.65 flush to west wall
    maxX: -(STAIRCASE_DIMS.upperFlightCenterOffsetX - STAIRCASE_DIMS.upperFlightWidth / 2), // -4.50
    minY: ELEVATIONS.upperFloorY - STAIRCASE_DIMS.upperLandingThickness,
    maxY: ELEVATIONS.upperFloorY, // 6.80m exact match to upper flight step 16 top
    minZ: STAIRCASE_DIMS.midLandingMaxZ + STAIRCASE_DIMS.upperStepCount * STAIRCASE_DIMS.upperTread, // -26.72
    maxZ: NORTH_SALON_DIMS.maxZ - HALF_W, // -24.35 flush to dividing wall
  },
  {
    id: 'stair-upper-landing-east',
    role: 'landing',
    surface: 'lightMarble',
    minX: STAIRCASE_DIMS.upperFlightCenterOffsetX - STAIRCASE_DIMS.upperFlightWidth / 2, // +4.50
    maxX: NORTH_SALON_DIMS.maxX - HALF_W, // +11.65 flush to east wall
    minY: ELEVATIONS.upperFloorY - STAIRCASE_DIMS.upperLandingThickness,
    maxY: ELEVATIONS.upperFloorY, // 6.80m exact match to upper flight step 16 top
    minZ: STAIRCASE_DIMS.midLandingMaxZ + STAIRCASE_DIMS.upperStepCount * STAIRCASE_DIMS.upperTread, // -26.72
    maxZ: NORTH_SALON_DIMS.maxZ - HALF_W, // -24.35 flush to dividing wall
  },
]);

export const ALL_FINISHED_FLOOR_SURFACES: readonly StructuralFloorSlab[] = Object.freeze([
  ...FINISHED_FLOOR_SLABS,
  ...EXTERIOR_GROUND_SLABS,
  ...STAIR_LANDING_SLABS,
]);

/**
 * Single continuous ceremonial burgundy carpet runner spanning Grand Hall -> First Gallery -> North Salon.
 * Built as an actual thin woven carpet slab (1.6cm thick seated strictly on y=1.200m),
 * avoiding coplanar planes or polygonOffset hacks.
 */
export const FLOOR_RUNNER_SPEC = Object.freeze({
  minZ: STAIRCASE_DIMS.startZ, // -26.40 flush to lower stair flight riser
  maxZ: EXTERIOR_DIMS.facadeFrontZ - (WALL_THICKNESS + 0.42) / 2, // +7.44 flush to main entrance dark marble sill
  width: 3.4,
  thickness: 0.016,
  trimWidth: 0.09,
  trimThickness: 0.018,
  trimOffsetX: 1.745, // strictly outside carpet width 1.70m -> zero overlap
  baseY: FLOOR_TOP,
});

/**
 * Exact non-overlapping architectural wall segments for the entire palace.
 * Shared verbatim by rendering components, wall-junction unit tests,
 * and camera collision protection.
 */
export const WALL_SEGMENTS: readonly WallSegment[] = Object.freeze([
  // --- Central Grand Hall South Front Facade (z = +8.0, spans x: -11.65..+11.65 between side walls) ---
  {
    id: 'facade-south-west',
    group: 'exterior',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -11.65,
    maxX: -EXTERIOR_DIMS.doorWidth / 2,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.maxZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },
  {
    id: 'facade-south-east',
    group: 'exterior',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: EXTERIOR_DIMS.doorWidth / 2,
    maxX: 11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.maxZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },
  {
    id: 'facade-south-header',
    group: 'exterior',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -EXTERIOR_DIMS.doorWidth / 2,
    maxX: EXTERIOR_DIMS.doorWidth / 2,
    minY: FLOOR_TOP + EXTERIOR_DIMS.doorHeight,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.maxZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },

  // --- Grand Hall West & East Dividing Walls (x = ±12.0, full z: -8.35..+8.35 corner-wrapped) ---
  {
    id: 'grand-hall-west-south',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -12.35,
    maxX: -11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.sidePortalWidth / 2,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },
  {
    id: 'grand-hall-west-north',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -12.35,
    maxX: -11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: -GRAND_HALL_DIMS.sidePortalWidth / 2,
  },
  {
    id: 'grand-hall-west-header',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -12.35,
    maxX: -11.65,
    minY: FLOOR_TOP + GRAND_HALL_DIMS.sidePortalHeight,
    maxY: GRAND_CEIL,
    minZ: -GRAND_HALL_DIMS.sidePortalWidth / 2,
    maxZ: GRAND_HALL_DIMS.sidePortalWidth / 2,
  },
  {
    id: 'grand-hall-east-south',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: 11.65,
    maxX: 12.35,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.sidePortalWidth / 2,
    maxZ: GRAND_HALL_DIMS.maxZ + HALF_W,
  },
  {
    id: 'grand-hall-east-north',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: 11.65,
    maxX: 12.35,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: -GRAND_HALL_DIMS.sidePortalWidth / 2,
  },
  {
    id: 'grand-hall-east-header',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: 11.65,
    maxX: 12.35,
    minY: FLOOR_TOP + GRAND_HALL_DIMS.sidePortalHeight,
    maxY: GRAND_CEIL,
    minZ: -GRAND_HALL_DIMS.sidePortalWidth / 2,
    maxZ: GRAND_HALL_DIMS.sidePortalWidth / 2,
  },

  // --- Grand Hall / First Gallery Dividing Wall (z = -8.0, spans x: -11.65..+11.65) ---
  {
    id: 'grand-hall-north-west',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -11.65,
    maxX: -GRAND_HALL_DIMS.northArchWidth / 2,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.minZ + HALF_W,
  },
  {
    id: 'grand-hall-north-east',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: GRAND_HALL_DIMS.northArchWidth / 2,
    maxX: 11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.minZ + HALF_W,
  },
  {
    id: 'grand-hall-north-header',
    group: 'grand-hall',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -GRAND_HALL_DIMS.northArchWidth / 2,
    maxX: GRAND_HALL_DIMS.northArchWidth / 2,
    minY: FLOOR_TOP + GRAND_HALL_DIMS.northArchHeight,
    maxY: GRAND_CEIL,
    minZ: GRAND_HALL_DIMS.minZ - HALF_W,
    maxZ: GRAND_HALL_DIMS.minZ + HALF_W,
  },

  // --- Continuous Double-Height Core Outer Walls (First Gallery + North Salon, z: -38.35..-8.35) ---
  // Single continuous mesh per side eliminates the z = -24 overlap between rooms.
  {
    id: 'core-west-wall',
    group: 'core',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -12.35,
    maxX: -11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: NORTH_SALON_DIMS.minZ - HALF_W, // -38.35
    maxZ: GRAND_HALL_DIMS.minZ - HALF_W, // -8.35 flush with Grand Hall west wall
  },
  {
    id: 'core-east-wall',
    group: 'core',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: 11.65,
    maxX: 12.35,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: NORTH_SALON_DIMS.minZ - HALF_W, // -38.35
    maxZ: GRAND_HALL_DIMS.minZ - HALF_W, // -8.35 flush with Grand Hall east wall
  },

  // --- First Gallery / North Salon Dividing Wall (z = -24.0, spans x: -11.65..+11.65) ---
  {
    id: 'first-gallery-north-west',
    group: 'first-gallery',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -11.65,
    maxX: -FIRST_GALLERY_DIMS.northArchWidth / 2,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: FIRST_GALLERY_DIMS.minZ - HALF_W,
    maxZ: FIRST_GALLERY_DIMS.minZ + HALF_W,
  },
  {
    id: 'first-gallery-north-east',
    group: 'first-gallery',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: FIRST_GALLERY_DIMS.northArchWidth / 2,
    maxX: 11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: FIRST_GALLERY_DIMS.minZ - HALF_W,
    maxZ: FIRST_GALLERY_DIMS.minZ + HALF_W,
  },
  {
    id: 'first-gallery-north-header',
    group: 'first-gallery',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -FIRST_GALLERY_DIMS.northArchWidth / 2,
    maxX: FIRST_GALLERY_DIMS.northArchWidth / 2,
    minY: FLOOR_TOP + FIRST_GALLERY_DIMS.northArchHeight,
    maxY: GRAND_CEIL,
    minZ: FIRST_GALLERY_DIMS.minZ - HALF_W,
    maxZ: FIRST_GALLERY_DIMS.minZ + HALF_W,
  },

  // --- Rear North Exterior Wall (z = -38.0, spans strictly between core walls x: -11.65..+11.65) ---
  {
    id: 'north-salon-rear-wall',
    group: 'north-salon',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: -11.65,
    maxX: 11.65,
    minY: FLOOR_TOP,
    maxY: GRAND_CEIL,
    minZ: NORTH_SALON_DIMS.minZ - HALF_W,
    maxZ: NORTH_SALON_DIMS.minZ + HALF_W,
  },

  // --- West Wing Enclosure (x: -26.35..-12.35, zero corner overlap) ---
  {
    id: 'west-wing-outer',
    group: 'west-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.westMinX - HALF_W,
    maxX: WING_GALLERY_DIMS.westMinX + HALF_W,
    minY: FLOOR_TOP,
    maxY: GALLERY_CEIL,
    minZ: WING_GALLERY_DIMS.minZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.maxZ + HALF_W,
  },
  {
    id: 'west-wing-north',
    group: 'west-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.westMinX + HALF_W, // -25.65 flush to outer wall
    maxX: WING_GALLERY_DIMS.westMaxX - HALF_W, // -12.35 flush to Grand Hall wall
    minY: FLOOR_TOP,
    maxY: GALLERY_CEIL,
    minZ: WING_GALLERY_DIMS.minZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.minZ + HALF_W,
  },
  {
    id: 'west-wing-south',
    group: 'west-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.westMinX + HALF_W,
    maxX: WING_GALLERY_DIMS.westMaxX - HALF_W,
    minY: FLOOR_TOP,
    maxY: 10.0, // single continuous wall up through upper blind attic facade (no stacked duplicate!)
    minZ: WING_GALLERY_DIMS.maxZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.maxZ + HALF_W,
  },

  // --- East Wing Enclosure (x: +12.35..+26.35, zero corner overlap) ---
  {
    id: 'east-wing-outer',
    group: 'east-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.eastMaxX - HALF_W,
    maxX: WING_GALLERY_DIMS.eastMaxX + HALF_W,
    minY: FLOOR_TOP,
    maxY: GALLERY_CEIL,
    minZ: WING_GALLERY_DIMS.minZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.maxZ + HALF_W,
  },
  {
    id: 'east-wing-north',
    group: 'east-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.eastMinX + HALF_W, // +12.35 flush to Grand Hall wall
    maxX: WING_GALLERY_DIMS.eastMaxX - HALF_W, // +25.65 flush to outer wall
    minY: FLOOR_TOP,
    maxY: GALLERY_CEIL,
    minZ: WING_GALLERY_DIMS.minZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.minZ + HALF_W,
  },
  {
    id: 'east-wing-south',
    group: 'east-wing',
    material: 'ivoryLimestone',
    castShadow: true,
    minX: WING_GALLERY_DIMS.eastMinX + HALF_W,
    maxX: WING_GALLERY_DIMS.eastMaxX - HALF_W,
    minY: FLOOR_TOP,
    maxY: 10.0, // single continuous wall up through upper blind attic facade
    minZ: WING_GALLERY_DIMS.maxZ - HALF_W,
    maxZ: WING_GALLERY_DIMS.maxZ + HALF_W,
  },
]);
