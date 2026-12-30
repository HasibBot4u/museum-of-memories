/**
 * Phase 1 domain foundation for The Museum of Memories.
 *
 * Holds locked V1 structural constants, distinct identifier types, and
 * copy descriptors used by the placeholder landing screen.
 *
 * Future phases will attach:
 * - Phase 2: 3D world coordinates & empty frame geometry per SlotId
 * - Phase 3: Story Mode timeline & Free Mode collision/movement controllers
 * - Phase 4: Supabase schema mapping & Cloudflare Workers API contracts
 * - Phase 5: Google Drive Museum Library & Google Picker import types
 */

/** Nominal brand helper so distinct museum IDs cannot be accidentally mixed. */
type Brand<TValue, TBrand extends string> = TValue & {
  readonly __brand: TBrand;
};

/** Physical file identifier inside Google Drive. Distinct from MediaId, SlotId, and FloorId. */
export type DriveFileId = Brand<string, 'DriveFileId'>;

/** Museum media record identifier stored in Supabase. Distinct from DriveFileId, SlotId, and FloorId. */
export type MediaId = Brand<string, 'MediaId'>;

/** Stable spatial frame identifier inside a floor. Distinct from DriveFileId, MediaId, and FloorId. */
export type SlotId = Brand<string, 'SlotId'>;

/** Stable identifier for the Ground Floor or an individual Friend Floor. */
export type FloorId = Brand<string, 'FloorId'>;

export type FloorKind = 'group-ground' | 'friend';

export const PROJECT_META = {
  title: 'The Museum of Memories',
  phaseLabel: 'Phase 1',
  statusLabel: 'Foundation in progress',
  shortDescription:
    'A mobile-first, interactive 3D museum website planned to preserve shared photos and videos across fixed gallery floors.',
} as const;

export const V1_STRUCTURE = {
  groundFloorSlotCount: 100,
  friendFloorSlotCount: 20,
  dynamicSlotCapacity: false,
} as const;

export interface FloorSpec {
  readonly kind: FloorKind;
  readonly label: string;
  readonly slotCount: number;
  readonly summary: string;
}

export const FLOOR_SPECS: readonly FloorSpec[] = [
  {
    kind: 'group-ground',
    label: 'Ground Floor — Group Gallery',
    slotCount: V1_STRUCTURE.groundFloorSlotCount,
    summary:
      'Fixed gallery capacity for shared memories. Every frame holds a stable ID and predefined 3D position; empty frames remain visible.',
  },
  {
    kind: 'friend',
    label: 'Friend Floors — Individual Galleries',
    slotCount: V1_STRUCTURE.friendFloorSlotCount,
    summary:
      'Each individual floor is capped at exactly 20 fixed media slots. Dynamic slot expansion is intentionally excluded from V1.',
  },
] as const;

export interface UpcomingModeDescriptor {
  readonly id: 'story' | 'free';
  readonly name: string;
  readonly status: 'Upcoming';
  readonly summary: string;
  readonly plannedBehaviours: readonly string[];
}

export const UPCOMING_MODES: readonly UpcomingModeDescriptor[] = [
  {
    id: 'story',
    name: 'Story Mode',
    status: 'Upcoming',
    summary:
      'A guided, scroll-paced walkthrough through published memories with camera inspection while paused.',
    plannedBehaviours: [
      'Controlled vertical scroll input with a maximum progression speed',
      'Character and timeline stop whenever scroll input stops',
      'Visits only published, active, and available media slots',
      'Empty slots remain visible but are not stopping points',
      'Returns outside to the starting composition and resets cleanly',
    ],
  },
  {
    id: 'free',
    name: 'Free Mode',
    status: 'Upcoming',
    summary:
      'Unrestricted physical exploration across walkable floors, including empty frames, with no teleportation.',
    plannedBehaviours: [
      'Virtual joystick controls Character movement',
      'Separate touch-drag control rotates the Camera',
      'Empty frames can be approached and inspected up close',
      'Physical movement respects collision and walkable boundaries',
      'Transitioning from Story Mode preserves position, floor, orientation, camera, and door state',
    ],
  },
] as const;

export interface IdentifierRole {
  readonly typeName: string;
  readonly scope: string;
  readonly origin: string;
}

export const DISTINCT_IDENTIFIERS: readonly IdentifierRole[] = [
  {
    typeName: 'FloorId',
    scope: 'Identifies the Ground Floor or an individual Friend Floor',
    origin: 'Supabase / spatial schema',
  },
  {
    typeName: 'SlotId',
    scope: 'Identifies a fixed frame position inside a specific floor',
    origin: 'Museum floor layout',
  },
  {
    typeName: 'MediaId',
    scope: 'Identifies a curated museum record and its metadata',
    origin: 'Supabase database',
  },
  {
    typeName: 'DriveFileId',
    scope: 'Identifies the physical photo or video file in storage',
    origin: 'Google Drive (Museum Library)',
  },
] as const;

const FLOOR_ID_PATTERN = /^(floor-ground|floor-friend-[a-z0-9-]+)$/;
const SLOT_ID_PATTERN = /^(floor-ground|floor-friend-[a-z0-9-]+)::slot-\d{3}$/;

export function createGroundFloorId(): FloorId {
  return 'floor-ground' as FloorId;
}

export function createFriendFloorId(index: number): FloorId {
  if (!Number.isInteger(index) || index < 1) {
    throw new RangeError('Friend floor index must be a positive integer.');
  }
  const padded = String(index).padStart(2, '0');
  return `floor-friend-${padded}` as FloorId;
}

export function isValidFloorId(value: string): value is FloorId {
  return FLOOR_ID_PATTERN.test(value);
}

export function getFixedSlotCountForFloor(kind: FloorKind): number {
  return kind === 'group-ground'
    ? V1_STRUCTURE.groundFloorSlotCount
    : V1_STRUCTURE.friendFloorSlotCount;
}

export function buildFloorSlotIds(floorId: FloorId, kind: FloorKind): readonly SlotId[] {
  if (!isValidFloorId(floorId)) {
    throw new Error(`Invalid floor ID: ${floorId}`);
  }
  if (kind === 'group-ground' && floorId !== 'floor-ground') {
    throw new Error('Ground floor kind must use floor-ground as its FloorId.');
  }
  if (kind === 'friend' && floorId === 'floor-ground') {
    throw new Error('Friend floor kind cannot use floor-ground as its FloorId.');
  }

  const slotCount = getFixedSlotCountForFloor(kind);
  return Array.from({ length: slotCount }, (_, zeroBasedIndex) => {
    const slotNumber = String(zeroBasedIndex + 1).padStart(3, '0');
    return `${floorId}::slot-${slotNumber}` as SlotId;
  });
}

export function isValidSlotId(value: string): value is SlotId {
  return SLOT_ID_PATTERN.test(value);
}
