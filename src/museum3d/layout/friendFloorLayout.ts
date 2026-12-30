import {
  buildFloorSlotIds,
  type FriendFloorId,
  isValidFriendFloorId,
} from '../../config/museumFoundation';
import {
  type SpatialMediaSlot,
  evenPositionsAlongSpan,
  normalFromRotationY,
} from './museumCoordinates';
import {
  ELEVATIONS,
  FRAME_DIMS,
  FRIEND_FLOOR_TEMPLATE_DIMS,
  WALL_THICKNESS,
} from './museumDimensions';

const INNER_WALL_INSET = WALL_THICKNESS / 2 + FRAME_DIMS.wallStandOff;
const FACE_SOUTH = 0;
const FACE_NORTH = Math.PI;
const FACE_EAST = Math.PI / 2;
const FACE_WEST = -Math.PI / 2;

/**
 * Reusable deterministic 20-slot gallery template for any valid FriendFloorId.
 * Never derives FloorId from display order or hardcodes personal/friend data.
 */
export function buildFriendFloorLayout(
  floorId: FriendFloorId,
  floorElevationY: number = ELEVATIONS.upperFloorY
): readonly SpatialMediaSlot[] {
  if (!isValidFriendFloorId(floorId)) {
    throw new RangeError(`Invalid FriendFloorId: ${String(floorId)}`);
  }
  if (!Number.isFinite(floorElevationY)) {
    throw new RangeError('Friend Floor elevation must be a finite number.');
  }

  const slotIds = buildFloorSlotIds(floorId, 'friend');
  const halfW = FRIEND_FLOOR_TEMPLATE_DIMS.width / 2;
  const halfD = FRIEND_FLOOR_TEMPLATE_DIMS.depth / 2;
  const y = floorElevationY + FRAME_DIMS.eyeCenterOffsetY;

  const anchors: Array<{ x: number; y: number; z: number; rotationY: number }> = [];

  // North wall — 6 slots
  for (const x of evenPositionsAlongSpan(-(halfW - 2.0), halfW - 2.0, 6)) {
    anchors.push({ x, y, z: -halfD + INNER_WALL_INSET, rotationY: FACE_SOUTH });
  }
  // West wall — 5 slots
  for (const z of evenPositionsAlongSpan(-(halfD - 1.8), halfD - 1.8, 5)) {
    anchors.push({ x: -halfW + INNER_WALL_INSET, y, z, rotationY: FACE_EAST });
  }
  // East wall — 5 slots
  for (const z of evenPositionsAlongSpan(-(halfD - 1.8), halfD - 1.8, 5)) {
    anchors.push({ x: halfW - INNER_WALL_INSET, y, z, rotationY: FACE_WEST });
  }
  // South wall flanking entry doorway — 2 west + 2 east
  for (const x of [-6.8, -4.1, 4.1, 6.8]) {
    anchors.push({ x, y, z: halfD - INNER_WALL_INSET, rotationY: FACE_NORTH });
  }

  if (anchors.length !== slotIds.length) {
    throw new Error(
      `Friend Floor anchor count (${anchors.length}) must match domain slot count (${slotIds.length}).`
    );
  }

  return Object.freeze(
    slotIds.map((slotId, idx) => {
      const anchor = anchors[idx];
      return {
        floorId,
        slotId,
        zoneId: 'friend-gallery' as const,
        position: { x: anchor.x, y: anchor.y, z: anchor.z },
        rotationY: anchor.rotationY,
        normal: normalFromRotationY(anchor.rotationY),
      };
    })
  );
}
