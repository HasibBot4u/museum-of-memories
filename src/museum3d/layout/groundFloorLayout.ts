import {
  buildFloorSlotIds,
  GROUND_FLOOR_ID,
} from '../../config/museumFoundation';
import {
  type GroundGalleryZoneId,
  type SpatialMediaSlot,
  evenPositionsAlongSpan,
  normalFromRotationY,
} from './museumCoordinates';
import {
  FIRST_GALLERY_DIMS,
  FRAME_DIMS,
  GRAND_HALL_DIMS,
  NORTH_SALON_DIMS,
  WALL_THICKNESS,
  WING_GALLERY_DIMS,
} from './museumDimensions';

interface RawSlotAnchor {
  readonly zoneId: GroundGalleryZoneId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
}

const EYE_Y = GRAND_HALL_DIMS.floorY + FRAME_DIMS.eyeCenterOffsetY;
const OFFSET = FRAME_DIMS.wallStandOff;
const INNER_WALL_INSET = WALL_THICKNESS / 2 + OFFSET;

const FACE_SOUTH = 0; // +Z
const FACE_NORTH = Math.PI; // -Z
const FACE_EAST = Math.PI / 2; // +X
const FACE_WEST = -Math.PI / 2; // -X

function buildGroundFloorAnchors(): readonly RawSlotAnchor[] {
  const anchors: RawSlotAnchor[] = [];

  // Zone 1: Grand Hall (20 slots)
  // South wall (z = +8 inner face facing north) — 2 west + 2 east of entrance
  for (const x of [-9.4, -5.8, 5.8, 9.4]) {
    anchors.push({
      zoneId: 'grand-hall',
      x,
      y: EYE_Y,
      z: GRAND_HALL_DIMS.maxZ - INNER_WALL_INSET,
      rotationY: FACE_NORTH,
    });
  }
  // North wall (z = -8 inner face facing south) — 2 west + 2 east of main arch
  for (const x of [-9.4, -6.2, 6.2, 9.4]) {
    anchors.push({
      zoneId: 'grand-hall',
      x,
      y: EYE_Y,
      z: GRAND_HALL_DIMS.minZ + INNER_WALL_INSET,
      rotationY: FACE_SOUTH,
    });
  }
  // West wall (x = -12 inner face facing east) — 3 south + 3 north of west portal
  for (const z of [-6.75, -5.05, -3.35, 3.35, 5.05, 6.75]) {
    anchors.push({
      zoneId: 'grand-hall',
      x: GRAND_HALL_DIMS.minX + INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_EAST,
    });
  }
  // East wall (x = +12 inner face facing west) — 3 south + 3 north of east portal
  for (const z of [-6.75, -5.05, -3.35, 3.35, 5.05, 6.75]) {
    anchors.push({
      zoneId: 'grand-hall',
      x: GRAND_HALL_DIMS.maxX - INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_WEST,
    });
  }

  // Zone 2: First Gallery (20 slots)
  // West wall — 5 slots
  for (const z of evenPositionsAlongSpan(-21.8, -10.2, 5)) {
    anchors.push({
      zoneId: 'first-gallery',
      x: FIRST_GALLERY_DIMS.minX + INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_EAST,
    });
  }
  // East wall — 5 slots
  for (const z of evenPositionsAlongSpan(-21.8, -10.2, 5)) {
    anchors.push({
      zoneId: 'first-gallery',
      x: FIRST_GALLERY_DIMS.maxX - INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_WEST,
    });
  }
  // South wall flanking Grand Hall archway — 3 west + 3 east
  for (const x of [-10.0, -7.7, -5.4, 5.4, 7.7, 10.0]) {
    anchors.push({
      zoneId: 'first-gallery',
      x,
      y: EYE_Y,
      z: FIRST_GALLERY_DIMS.maxZ - INNER_WALL_INSET,
      rotationY: FACE_NORTH,
    });
  }
  // North wall flanking North Salon archway — 2 west + 2 east
  for (const x of [-9.4, -6.2, 6.2, 9.4]) {
    anchors.push({
      zoneId: 'first-gallery',
      x,
      y: EYE_Y,
      z: FIRST_GALLERY_DIMS.minZ + INNER_WALL_INSET,
      rotationY: FACE_SOUTH,
    });
  }

  // Zone 3: West Gallery Wing (20 slots)
  // West outer wall — 6 slots
  for (const z of evenPositionsAlongSpan(-6.2, 6.2, 6)) {
    anchors.push({
      zoneId: 'west-gallery',
      x: WING_GALLERY_DIMS.westMinX + INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_EAST,
    });
  }
  // North wall — 5 slots
  for (const x of evenPositionsAlongSpan(-23.8, -14.2, 5)) {
    anchors.push({
      zoneId: 'west-gallery',
      x,
      y: EYE_Y,
      z: WING_GALLERY_DIMS.minZ + INNER_WALL_INSET,
      rotationY: FACE_SOUTH,
    });
  }
  // South wall — 5 slots
  for (const x of evenPositionsAlongSpan(-23.8, -14.2, 5)) {
    anchors.push({
      zoneId: 'west-gallery',
      x,
      y: EYE_Y,
      z: WING_GALLERY_DIMS.maxZ - INNER_WALL_INSET,
      rotationY: FACE_NORTH,
    });
  }
  // East inner wall flanking Grand Hall portal — 2 north + 2 south
  for (const z of [-6.0, -4.0, 4.0, 6.0]) {
    anchors.push({
      zoneId: 'west-gallery',
      x: WING_GALLERY_DIMS.westMaxX - INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_WEST,
    });
  }

  // Zone 4: East Gallery Wing (20 slots — symmetrical mirror of West Wing)
  // East outer wall — 6 slots
  for (const z of evenPositionsAlongSpan(-6.2, 6.2, 6)) {
    anchors.push({
      zoneId: 'east-gallery',
      x: WING_GALLERY_DIMS.eastMaxX - INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_WEST,
    });
  }
  // North wall — 5 slots
  for (const x of evenPositionsAlongSpan(14.2, 23.8, 5)) {
    anchors.push({
      zoneId: 'east-gallery',
      x,
      y: EYE_Y,
      z: WING_GALLERY_DIMS.minZ + INNER_WALL_INSET,
      rotationY: FACE_SOUTH,
    });
  }
  // South wall — 5 slots
  for (const x of evenPositionsAlongSpan(14.2, 23.8, 5)) {
    anchors.push({
      zoneId: 'east-gallery',
      x,
      y: EYE_Y,
      z: WING_GALLERY_DIMS.maxZ - INNER_WALL_INSET,
      rotationY: FACE_NORTH,
    });
  }
  // West inner wall flanking Grand Hall portal — 2 north + 2 south
  for (const z of [-6.0, -4.0, 4.0, 6.0]) {
    anchors.push({
      zoneId: 'east-gallery',
      x: WING_GALLERY_DIMS.eastMinX + INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_EAST,
    });
  }

  // Zone 5: North Staircase Salon (20 slots)
  // South wall flanking archway from First Gallery — 3 west + 3 east
  for (const x of [-10.0, -7.7, -5.4, 5.4, 7.7, 10.0]) {
    anchors.push({
      zoneId: 'north-salon',
      x,
      y: EYE_Y,
      z: NORTH_SALON_DIMS.maxZ - INNER_WALL_INSET,
      rotationY: FACE_NORTH,
    });
  }
  // West outer wall — 5 slots
  for (const z of evenPositionsAlongSpan(-35.6, -26.2, 5)) {
    anchors.push({
      zoneId: 'north-salon',
      x: NORTH_SALON_DIMS.minX + INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_EAST,
    });
  }
  // East outer wall — 5 slots
  for (const z of evenPositionsAlongSpan(-35.6, -26.2, 5)) {
    anchors.push({
      zoneId: 'north-salon',
      x: NORTH_SALON_DIMS.maxX - INNER_WALL_INSET,
      y: EYE_Y,
      z,
      rotationY: FACE_WEST,
    });
  }
  // North rear wall bays clearly outside staircase mid-landing (|x| > 6.8)
  for (const x of [-10.3, -8.3, 8.3, 10.3]) {
    anchors.push({
      zoneId: 'north-salon',
      x,
      y: EYE_Y,
      z: NORTH_SALON_DIMS.minZ + INNER_WALL_INSET,
      rotationY: FACE_SOUTH,
    });
  }

  return anchors;
}

/**
 * Generates the locked 100-slot Ground Floor spatial layout bound to the
 * canonical Phase 1 GROUND_FLOOR_ID and buildFloorSlotIds().
 */
export function buildGroundFloorLayout(): readonly SpatialMediaSlot[] {
  const slotIds = buildFloorSlotIds(GROUND_FLOOR_ID, 'group-ground');
  const anchors = buildGroundFloorAnchors();

  if (anchors.length !== slotIds.length) {
    throw new Error(
      `Ground Floor anchor count (${anchors.length}) must match domain slot count (${slotIds.length}).`
    );
  }

  return slotIds.map((slotId, idx) => {
    const anchor = anchors[idx];
    return {
      floorId: GROUND_FLOOR_ID,
      slotId,
      zoneId: anchor.zoneId,
      position: { x: anchor.x, y: anchor.y, z: anchor.z },
      rotationY: anchor.rotationY,
      normal: normalFromRotationY(anchor.rotationY),
    };
  });
}

export const GROUND_FLOOR_SLOT_LAYOUT: readonly SpatialMediaSlot[] =
  Object.freeze(buildGroundFloorLayout());

export const GROUND_FLOOR_ZONE_SUMMARY: Readonly<
  Record<GroundGalleryZoneId, number>
> = Object.freeze({
  'grand-hall': GROUND_FLOOR_SLOT_LAYOUT.filter((s) => s.zoneId === 'grand-hall').length,
  'first-gallery': GROUND_FLOOR_SLOT_LAYOUT.filter((s) => s.zoneId === 'first-gallery').length,
  'west-gallery': GROUND_FLOOR_SLOT_LAYOUT.filter((s) => s.zoneId === 'west-gallery').length,
  'east-gallery': GROUND_FLOOR_SLOT_LAYOUT.filter((s) => s.zoneId === 'east-gallery').length,
  'north-salon': GROUND_FLOOR_SLOT_LAYOUT.filter((s) => s.zoneId === 'north-salon').length,
});
