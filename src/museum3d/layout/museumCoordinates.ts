import type { FloorId, SlotId } from '../../config/museumFoundation';

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type GroundGalleryZoneId =
  | 'grand-hall'
  | 'first-gallery'
  | 'west-gallery'
  | 'east-gallery'
  | 'north-salon';

export type SlotZoneId = GroundGalleryZoneId | 'friend-gallery';

/**
 * Spatial placement record for one fixed media slot.
 * Keeps FloorId and SlotId strictly aligned with the Phase 1 domain model.
 */
export interface SpatialMediaSlot {
  readonly floorId: FloorId;
  readonly slotId: SlotId;
  readonly zoneId: SlotZoneId;
  readonly position: Vec3Tuple;
  /** Y-axis rotation in radians so the frame front faces into the walkable room. */
  readonly rotationY: number;
  /** Outward unit normal vector pointing from the wall into the gallery space. */
  readonly normal: Vec3Tuple;
}

export function isFiniteVec3(vec: Vec3Tuple): boolean {
  return (
    Number.isFinite(vec.x) &&
    Number.isFinite(vec.y) &&
    Number.isFinite(vec.z)
  );
}

export function isUnitVector(vec: Vec3Tuple, tolerance = 1e-4): boolean {
  if (!isFiniteVec3(vec)) {
    return false;
  }
  const length = Math.hypot(vec.x, vec.y, vec.z);
  return Math.abs(length - 1) <= tolerance;
}

/**
 * Computes the unit facing normal for a frame rotated around the +Y axis.
 * Local +Z is the front of the frame.
 */
export function normalFromRotationY(rotationY: number): Vec3Tuple {
  const x = Math.sin(rotationY);
  const z = Math.cos(rotationY);
  return {
    x: Math.abs(x) < 1e-12 ? 0 : x,
    y: 0,
    z: Math.abs(z) < 1e-12 ? 0 : z,
  };
}

export function evenPositionsAlongSpan(
  start: number,
  end: number,
  count: number
): readonly number[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('Slot span count must be a positive integer.');
  }
  if (count === 1) {
    return [(start + end) / 2];
  }
  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, idx) => start + idx * step);
}

export type CameraPresetId =
  | 'exterior'
  | 'grand-hall'
  | 'first-gallery'
  | 'internal-staircase';

export interface CameraPreset {
  readonly id: CameraPresetId;
  readonly label: string;
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
  readonly fov: number;
}

/**
 * Temporary Phase 2 developer inspection camera presets.
 * These are camera inspection views only — not Story Mode or Free Mode.
 *
 * Each view is an authored, collision-safe composition:
 * - Exterior: elevated three-quarter hero reveal that keeps the full palace,
 *   portico pediment, roof lantern, doors and entrance stairs in a 16:9 frame.
 * - Grand Hall: diagonal floor-level view across the chandelier, mezzanine,
 *   west portal, columns and north archway.
 * - First Gallery: diagonal gallery perspective along the framed west wall
 *   toward the north archway.
 * - Internal Staircase: elevated three-quarter view from the west mezzanine
 *   landing capturing the lower flight, mid-landing and both return flights.
 */
export const DEVELOPER_CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'exterior',
    label: 'Exterior',
    position: { x: 13, y: 11.5, z: 46.5 },
    target: { x: 4, y: 7.2, z: 8.5 },
    fov: 54,
  },
  {
    id: 'grand-hall',
    label: 'Grand Hall',
    position: { x: 11.0, y: 2.8, z: 7.2 },
    target: { x: -5.0, y: 5.8, z: -4.8 },
    fov: 62,
  },
  {
    id: 'first-gallery',
    label: 'First Gallery',
    position: { x: 9, y: 2.8, z: -10.5 },
    target: { x: -3.4, y: 3.0, z: -21.5 },
    fov: 62,
  },
  {
    id: 'internal-staircase',
    label: 'Internal Staircase',
    position: { x: -11.0, y: 9.2, z: -24.8 },
    target: { x: 3.4, y: 5.4, z: -30.8 },
    fov: 66,
  },
] as const;
