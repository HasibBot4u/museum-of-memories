/**
 * Centralized architectural dimensions for The Museum of Memories.
 *
 * Coordinate convention:
 * - 1 Three.js world unit ≈ 1.0 metre
 * - Right-handed Y-up coordinate system
 * - Origin (0, 0, 0): exterior ground plane centered on the main entrance axis
 * - +Z: South / exterior forecourt (visitor approaches looking North toward -Z)
 * - -Z: North / deeper museum interior
 * - +X: East wing, -X: West wing
 */

export const MUSEUM_ORIGIN = Object.freeze({ x: 0, y: 0, z: 0 });

export const FLOOR_SLAB_THICKNESS = 0.24;

export const ELEVATIONS = Object.freeze({
  exteriorGroundY: 0,
  lawnBedTopY: -0.04,
  structuralFoundationTopY: 1.2 - FLOOR_SLAB_THICKNESS, // 0.96m — strictly below finished marble floor
  groundFloorY: 1.2,
  upperFloorY: 6.8,
  galleryCeilingY: 6.8,
  grandCeilingY: 12.2,
  exteriorCorniceY: 12.8,
  exteriorParapetY: 14.1,
});

export const WALL_THICKNESS = 0.7;

export const EXTERIOR_DIMS = Object.freeze({
  facadeFrontZ: 8.0,
  buildingWidth: 52.0, // x: -26 to +26
  groundFloorDepth: 46.0, // z: -38 to +8
  porticoWidth: 14.4,
  porticoDepth: 3.4, // z: +8.0 to +11.4
  porticoFrontZ: 11.4,
  columnCount: 6,
  columnRadiusBottom: 0.44,
  columnRadiusTop: 0.36,
  columnHeight: 8.8,
  stairsWidth: 10.6,
  stairsStepCount: 8,
  stairsRiser: 0.15, // 8 * 0.15 = 1.20m exact match to groundFloorY
  stairsTread: 0.46,
  stairsStartZ: 15.08, // 15.08 - 8 * 0.46 = 11.40m exact match to porticoFrontZ
  stairCheekWidth: 0.92,
  stairCheekHeight: 1.44,
  doorJambWidth: 0.42,
  doorLeafThickness: 0.13,
  doorLeafInset: 0.04,
  doorHingeZOffset: -0.1,
  thresholdThickness: 0.03,
  doorWidth: 4.4,
  doorHeight: 5.2,
  doorLeafHeight: 4.15,
  doorOpenAngleRad: (78 * Math.PI) / 180,
});

export const GRAND_HALL_DIMS = Object.freeze({
  minX: -12.0,
  maxX: 12.0,
  minZ: -8.0,
  maxZ: 8.0,
  width: 24.0,
  depth: 16.0,
  floorY: ELEVATIONS.groundFloorY,
  ceilingY: ELEVATIONS.grandCeilingY,
  northArchWidth: 6.6,
  northArchHeight: 5.6,
  sidePortalWidth: 4.8,
  sidePortalHeight: 5.0,
  mezzanineDepth: 2.2,
});

export const FIRST_GALLERY_DIMS = Object.freeze({
  minX: -12.0,
  maxX: 12.0,
  minZ: -24.0,
  maxZ: -8.0,
  width: 24.0,
  depth: 16.0,
  floorY: ELEVATIONS.groundFloorY,
  ceilingY: ELEVATIONS.galleryCeilingY,
  northArchWidth: 6.6,
  northArchHeight: 4.8,
});

export const WING_GALLERY_DIMS = Object.freeze({
  westMinX: -26.0,
  westMaxX: -12.0,
  eastMinX: 12.0,
  eastMaxX: 26.0,
  minZ: -8.0,
  maxZ: 8.0,
  width: 14.0,
  depth: 16.0,
  floorY: ELEVATIONS.groundFloorY,
  ceilingY: ELEVATIONS.galleryCeilingY,
});

export const NORTH_SALON_DIMS = Object.freeze({
  minX: -12.0,
  maxX: 12.0,
  minZ: -38.0,
  maxZ: -24.0,
  width: 24.0,
  depth: 14.0,
  floorY: ELEVATIONS.groundFloorY,
  ceilingY: ELEVATIONS.grandCeilingY,
});

export const STAIRCASE_DIMS = Object.freeze({
  centerX: 0,
  startZ: -26.4,
  lowerWidth: 4.4,
  lowerStepCount: 16,
  riser: 0.175, // 16 * 0.175 = 2.80m -> midLandingY = 4.00m
  lowerTread: 0.34, // run = 5.44m -> ends at z = -31.84
  midLandingY: 4.0,
  midLandingMinZ: -37.2,
  midLandingMaxZ: -31.84,
  midLandingHalfWidth: 6.8,
  upperFlightWidth: 2.3,
  upperStepCount: 16, // 16 * 0.175 = 2.80m -> reaches upperFloorY = 6.80m
  upperTread: 0.32, // run = 5.12m -> ends at z = -26.72
  upperFlightCenterOffsetX: 5.65,
  midLandingThickness: 0.36,
  upperLandingThickness: 0.38,
});

export const FRAME_DIMS = Object.freeze({
  outerWidth: 1.48,
  outerHeight: 1.88,
  outerDepth: 0.11,
  matWidth: 1.24,
  matHeight: 1.64,
  eyeCenterOffsetY: 2.05, // 1.20 + 2.05 = 3.25m center height on ground floor
  wallStandOff: 0.08, // slightly proud of finished wall face
});

export const FRIEND_FLOOR_TEMPLATE_DIMS = Object.freeze({
  width: 18.0, // x: -9 to +9
  depth: 12.0, // z: -6 to +6
  ceilingHeight: 4.8,
  doorOpeningWidth: 2.6,
});
