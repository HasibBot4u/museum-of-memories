/**
 * Phase 1 domain foundation for The Museum of Memories.
 *
 * Holds locked V1 structural constants, distinct branded identifier types,
 * capacity-aware validators, and copy descriptors for the placeholder screen.
 *
 * Future phases will attach:
 * - Phase 2: 3D palace architecture, floors, fixed coordinates & empty frames per SlotId
 * - Phase 3: Character, camera, collision, Story Mode, Free Mode, transitions, media viewer & reset
 * - Phase 4: Admin Panel, Supabase schema/auth/permissions & Google Drive Museum Library sync
 * - Phase 5: Mobile optimization, performance, PWA, security hardening, backups & launch testing
 */

/** Nominal brand helper so distinct museum IDs cannot be accidentally mixed. */
type Brand<TValue, TBrand extends string> = TValue & {
  readonly __brand: TBrand;
};

/** Stable opaque identifier specifically for the permanent Ground Floor. */
export type GroundFloorId = Brand<'floor-ground', 'GroundFloorId'>;

/** Stable opaque identifier specifically for an individual Friend Floor. Never derived from display order. */
export type FriendFloorId = Brand<string, 'FriendFloorId'>;

/** Stable opaque identifier for either the Ground Floor or an individual Friend Floor. */
export type FloorId = GroundFloorId | FriendFloorId;

/** Stable identifier for an individual friend record in Supabase. Distinct from FloorId. */
export type FriendId = Brand<string, 'FriendId'>;

/** Stable spatial frame identifier inside a specific floor. Distinct from FloorId, FriendId, MediaId, DriveFileId, and DriveAccountId. */
export type SlotId = Brand<string, 'SlotId'>;

/** Museum media record identifier stored in Supabase. Distinct from DriveFileId and DriveAccountId. */
export type MediaId = Brand<string, 'MediaId'>;

/** Physical file identifier inside Google Drive. Distinct from MediaId, SlotId, FloorId, FriendId, and DriveAccountId. */
export type DriveFileId = Brand<string, 'DriveFileId'>;

/** Google Drive account identifier owning or authorizing the dedicated Museum Library. */
export type DriveAccountId = Brand<string, 'DriveAccountId'>;

export type FloorKind = 'group-ground' | 'friend';

export const GROUND_FLOOR_ID: GroundFloorId = 'floor-ground' as GroundFloorId;

export const PROJECT_META = {
  title: 'The Museum of Memories',
  phaseLabel: 'Phase 1',
  statusLabel: 'Foundation verified',
  shortDescription:
    'A mobile-first, interactive 3D museum website planned to preserve shared photos and videos across fixed gallery floors.',
} as const;

export const V1_STRUCTURE = {
  groundFloorSlotCount: 100,
  friendFloorSlotCount: 20,
  dynamicSlotCapacity: false,
} as const;

export interface GroundFloorIdentityRecord {
  readonly floorId: GroundFloorId;
  readonly kind: 'group-ground';
  /** Ground Floor display order is permanently 0. */
  readonly displayOrder: 0;
  readonly friendId?: never;
}

export interface FriendFloorIdentityRecord {
  readonly floorId: FriendFloorId;
  readonly kind: 'friend';
  /** Mutable presentation order (positive integer >= 1). Changing displayOrder must never mutate floorId or friendId. */
  readonly displayOrder: number;
  /** Distinct friend record reference required for Friend Floors; never equal to floorId. */
  readonly friendId: FriendId;
}

export type FloorIdentityRecord =
  | GroundFloorIdentityRecord
  | FriendFloorIdentityRecord;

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
      'A guided walkthrough driven by controlled vertical scroll input and a deterministic timeline, with camera inspection while paused.',
    plannedBehaviours: [
      'Controlled vertical scroll input with a maximum progression speed',
      'Character and timeline stop whenever scroll input stops',
      'Visits only published, active, and available media slots',
      'Empty frames remain visible; floors with no eligible media are traversed without stopping',
      'After the last floor, returns outside to the starting composition and resets cleanly',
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
      'Independent touch-drag control rotates the Camera',
      'Empty frames can be approached and inspected up close',
      'Physical movement respects collision and walkable boundaries',
      'Story → Free preserves world state; Free → Story walks physically to the nearest future waypoint',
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
    scope: 'Opaque, stable identity for a floor (independent of display order)',
    origin: 'Supabase / spatial schema',
  },
  {
    typeName: 'FriendId',
    scope: 'Identifies an individual friend record separately from FloorId',
    origin: 'Supabase database',
  },
  {
    typeName: 'SlotId',
    scope: 'Identifies a fixed frame position bound to a specific FloorId',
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
  {
    typeName: 'DriveAccountId',
    scope: 'Identifies the Google Drive account owning or authorizing the library',
    origin: 'Google Drive authorization',
  },
] as const;

/**
 * Friend Floor IDs must contain an opaque token (at least 8 chars, lowercase
 * alphanumeric/hyphens, containing at least one letter, and never starting or
 * ending with a hyphen). Purely ordinal values like "01" or "2" are rejected
 * so display order can never become a FloorId.
 */
const FRIEND_OPAQUE_TOKEN_PATTERN = /^(?=.*[a-z])[a-z0-9](?:[a-z0-9-]{6,62}[a-z0-9])$/;
const FRIEND_FLOOR_ID_PATTERN = /^floor-friend-(?=.*[a-z])[a-z0-9](?:[a-z0-9-]{6,62}[a-z0-9])$/;
const FRIEND_ID_PATTERN = /^friend-(?=.*[a-z])[a-z0-9](?:[a-z0-9-]{6,62}[a-z0-9])$/;
const SLOT_ID_PARSE_PATTERN = /^([a-z0-9-]+)::slot-(\d{3})$/;

function assertValidOpaqueFriendToken(token: unknown): asserts token is string {
  if (typeof token !== 'string' || !FRIEND_OPAQUE_TOKEN_PATTERN.test(token)) {
    throw new RangeError(
      'Friend floor opaque token must be 8–64 lowercase alphanumeric/hyphen characters and include at least one letter (ordinal indices are not allowed).'
    );
  }
}

/** UUID hex output can theoretically contain no letters, so regenerate until it satisfies the same validator. */
function generateOpaqueFriendToken(): string {
  for (;;) {
    const generated = globalThis.crypto.randomUUID().toLowerCase().replaceAll('-', '');
    if (FRIEND_OPAQUE_TOKEN_PATTERN.test(generated)) return generated;
  }
}

export function createGroundFloorId(): GroundFloorId {
  return GROUND_FLOOR_ID;
}

/**
 * Creates a stable, opaque Friend Floor ID independent of display order.
 * Pass no argument to generate a new random UUID-backed ID, or pass an
 * already-persisted opaque token (never a floor number or display index).
 */
export function createFriendFloorId(opaqueToken?: string): FriendFloorId {
  if (opaqueToken === undefined) {
    return `floor-friend-${generateOpaqueFriendToken()}` as FriendFloorId;
  }

  assertValidOpaqueFriendToken(opaqueToken);
  return `floor-friend-${opaqueToken}` as FriendFloorId;
}

export function createFriendId(opaqueToken?: string): FriendId {
  if (opaqueToken === undefined) {
    return `friend-${generateOpaqueFriendToken()}` as FriendId;
  }

  assertValidOpaqueFriendToken(opaqueToken);
  return `friend-${opaqueToken}` as FriendId;
}

export function isValidFriendId(value: unknown): value is FriendId {
  return typeof value === 'string' && FRIEND_ID_PATTERN.test(value);
}

export function isValidGroundFloorId(value: unknown): value is GroundFloorId {
  return value === GROUND_FLOOR_ID;
}

export function isValidFriendFloorId(value: unknown): value is FriendFloorId {
  return typeof value === 'string' && FRIEND_FLOOR_ID_PATTERN.test(value);
}

export function isValidFloorId(value: unknown): value is FloorId {
  return isValidGroundFloorId(value) || isValidFriendFloorId(value);
}

export function getFloorKindFromId(floorId: FloorId): FloorKind {
  if (!isValidFloorId(floorId)) {
    throw new RangeError(`Invalid floor ID: ${String(floorId)}`);
  }
  return isValidGroundFloorId(floorId) ? 'group-ground' : 'friend';
}

export function getFixedSlotCountForFloor(kind: FloorKind): number {
  if (kind === 'group-ground') return V1_STRUCTURE.groundFloorSlotCount;
  if (kind === 'friend') return V1_STRUCTURE.friendFloorSlotCount;
  throw new RangeError(`Invalid floor kind: ${String(kind)}`);
}

function assertValidGroundDisplayOrder(displayOrder: unknown): asserts displayOrder is 0 {
  if (typeof displayOrder !== 'number' || !Object.is(displayOrder, 0)) {
    throw new RangeError('Ground floor displayOrder must always be 0.');
  }
}

function assertValidFriendDisplayOrder(displayOrder: unknown): asserts displayOrder is number {
  if (typeof displayOrder !== 'number' || !Number.isSafeInteger(displayOrder) || displayOrder < 1) {
    throw new RangeError('Friend floor displayOrder must be a positive integer within the safe integer range.');
  }
}

/**
 * Runtime guard enforcing discriminated FloorIdentityRecord invariants even if
 * a caller bypasses TypeScript via type casts. Malformed records are rejected
 * instead of falling through as Friend Floors.
 */
export function assertValidFloorIdentityRecord(
  record: unknown
): asserts record is FloorIdentityRecord {
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new TypeError('Floor identity record must be a non-null object.');
  }

  const candidate = record as Record<string, unknown>;
  const { kind, floorId, displayOrder } = candidate;

  if (typeof floorId !== 'string' || !isValidFloorId(floorId)) {
    throw new RangeError(`Invalid floor ID: ${String(floorId)}`);
  }

  if (kind === 'group-ground') {
    if (!isValidGroundFloorId(floorId)) {
      throw new RangeError('Ground floor kind must use floor-ground as its FloorId.');
    }
    if ('friendId' in candidate) {
      throw new TypeError('Ground floor record must not contain a friendId property.');
    }
    assertValidGroundDisplayOrder(displayOrder);
    return;
  }

  if (kind === 'friend') {
    if (!isValidFriendFloorId(floorId)) {
      throw new RangeError('Friend floor kind cannot use floor-ground as its FloorId.');
    }
    const { friendId } = candidate;
    if (typeof friendId !== 'string' || !isValidFriendId(friendId)) {
      throw new TypeError('Friend floor record must include a valid distinct FriendId.');
    }
    if (String(friendId) === String(floorId)) {
      throw new RangeError('FriendId and FloorId must remain distinct identifiers.');
    }
    assertValidFriendDisplayOrder(displayOrder);
    return;
  }

  throw new TypeError(`Invalid floor kind: ${String(kind)}`);
}

export function isValidFloorIdentityRecord(value: unknown): value is FloorIdentityRecord {
  try {
    assertValidFloorIdentityRecord(value);
    return true;
  } catch {
    return false;
  }
}

/** Reordering can widen a literal displayOrder; identity and extension fields stay intact. */
export type ReorderedFloorIdentity<T extends FloorIdentityRecord> =
  T extends GroundFloorIdentityRecord
    ? T
    : Omit<T, 'displayOrder'> & { readonly displayOrder: number };

export function reorderFloorDisplay<T extends FloorIdentityRecord>(
  floor: T,
  nextDisplayOrder: number
): ReorderedFloorIdentity<T> {
  assertValidFloorIdentityRecord(floor);

  if (floor.kind === 'group-ground') {
    if (!Object.is(nextDisplayOrder, 0)) {
      throw new RangeError(
        'Ground floor displayOrder is permanently fixed at 0 and cannot be moved.'
      );
    }
    // Preserve all valid extension properties without mutating the original record.
    return {
      ...floor,
      floorId: floor.floorId,
      kind: 'group-ground',
      displayOrder: 0,
    } as ReorderedFloorIdentity<T>;
  }

  assertValidFriendDisplayOrder(nextDisplayOrder);

  // Only displayOrder changes; floorId, kind, friendId, and extension properties are preserved.
  return {
    ...floor,
    floorId: floor.floorId,
    kind: 'friend',
    friendId: floor.friendId,
    displayOrder: nextDisplayOrder,
  } as ReorderedFloorIdentity<T>;
}

export function buildFloorSlotIds(floorId: FloorId, kind: FloorKind): readonly SlotId[] {
  if (!isValidFloorId(floorId)) {
    throw new Error(`Invalid floor ID: ${String(floorId)}`);
  }
  const slotCount = getFixedSlotCountForFloor(kind);
  if (kind === 'group-ground' && floorId !== GROUND_FLOOR_ID) {
    throw new Error('Ground floor kind must use floor-ground as its FloorId.');
  }
  if (kind === 'friend' && floorId === GROUND_FLOOR_ID) {
    throw new Error('Friend floor kind cannot use floor-ground as its FloorId.');
  }

  return Array.from({ length: slotCount }, (_, zeroBasedIndex) => {
    const slotNumber = String(zeroBasedIndex + 1).padStart(3, '0');
    return `${floorId}::slot-${slotNumber}` as SlotId;
  });
}

/**
 * Validates both the SlotId syntax, its embedded FloorId, and the locked V1
 * numeric capacity range (001–100 for Ground Floor, 001–020 for Friend Floors).
 */
export function isValidSlotId(value: unknown, expectedKind?: FloorKind): value is SlotId {
  if (typeof value !== 'string') {
    return false;
  }
  const match = SLOT_ID_PARSE_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const [, rawFloorId, rawSlotNumber] = match;
  if (!isValidFloorId(rawFloorId)) {
    return false;
  }

  const actualKind = getFloorKindFromId(rawFloorId);
  if (expectedKind !== undefined && actualKind !== expectedKind) {
    return false;
  }

  const slotNumber = Number(rawSlotNumber);
  const maxSlotCount = getFixedSlotCountForFloor(actualKind);
  return Number.isInteger(slotNumber) && slotNumber >= 1 && slotNumber <= maxSlotCount;
}
