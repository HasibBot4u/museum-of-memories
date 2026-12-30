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
 */
export const DEVELOPER_CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'exterior',
    label: 'Exterior',
    position: { x: 19.5, y: 8.2, z: 37.5 },
    target: { x: 0, y: 5.4, z: 12.2 },
    fov: 46,
  },
  {
    id: 'grand-hall',
    label: 'Grand Hall',
    position: { x: 0, y: 3.7, z: 6.4 },
    target: { x: 0, y: 5.2, z: -12.0 },
    fov: 58,
  },
  {
    id: 'first-gallery',
    label: 'First Gallery',
    position: { x: 6.2, y: 3.4, z: -10.5 },
    target: { x: -3.2, y: 3.3, z: -19.8 },
    fov: 54,
  },
  {
    id: 'internal-staircase',
    label: 'Internal Staircase',
    position: { x: 1.4, y: 4.5, z: -24.5 },
    target: { x: 0, y: 4.3, z: -33.2 },
    fov: 58,
  },
] as const;
