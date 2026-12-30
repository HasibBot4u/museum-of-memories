import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertValidFloorIdentityRecord,
  buildFloorSlotIds,
  createFriendFloorId,
  createFriendId,
  createGroundFloorId,
  DISTINCT_IDENTIFIERS,
  type DriveAccountId,
  type DriveFileId,
  type FloorIdentityRecord,
  type FriendFloorIdentityRecord,
  getFixedSlotCountForFloor,
  getFloorKindFromId,
  GROUND_FLOOR_ID,
  type GroundFloorIdentityRecord,
  isValidFloorId,
  isValidFloorIdentityRecord,
  isValidFriendId,
  isValidSlotId,
  type MediaId,
  reorderFloorDisplay,
  UPCOMING_MODES,
  V1_STRUCTURE,
} from './museumFoundation';

test('V1 fixed capacities match confirmed requirements', () => {
  assert.equal(V1_STRUCTURE.groundFloorSlotCount, 100);
  assert.equal(V1_STRUCTURE.friendFloorSlotCount, 20);
  assert.equal(V1_STRUCTURE.dynamicSlotCapacity, false);
  assert.equal(getFixedSlotCountForFloor('group-ground'), 100);
  assert.equal(getFixedSlotCountForFloor('friend'), 20);
});

test('Ground Floor generates exactly 100 unique, stable SlotIds with valid boundaries', () => {
  const groundId = createGroundFloorId();
  assert.equal(groundId, 'floor-ground');
  assert.equal(isValidFloorId(groundId), true);

  const slots = buildFloorSlotIds(groundId, 'group-ground');
  assert.equal(slots.length, 100);
  assert.equal(new Set(slots).size, 100);
  assert.equal(slots[0], 'floor-ground::slot-001');
  assert.equal(slots[99], 'floor-ground::slot-100');
  assert.equal(slots.every((slot) => isValidSlotId(slot, 'group-ground')), true);

  // Boundary checks: 001 and 100 valid; 000, 101, and 999 invalid
  assert.equal(isValidSlotId('floor-ground::slot-001'), true);
  assert.equal(isValidSlotId('floor-ground::slot-100'), true);
  assert.equal(isValidSlotId('floor-ground::slot-000'), false);
  assert.equal(isValidSlotId('floor-ground::slot-101'), false);
  assert.equal(isValidSlotId('floor-ground::slot-999'), false);
});

test('Friend Floor generates exactly 20 unique, stable SlotIds with valid boundaries', () => {
  const friendFloorId = createFriendFloorId('a1b2c3d4');
  assert.equal(friendFloorId, 'floor-friend-a1b2c3d4');
  assert.equal(isValidFloorId(friendFloorId), true);

  const slots = buildFloorSlotIds(friendFloorId, 'friend');
  assert.equal(slots.length, 20);
  assert.equal(new Set(slots).size, 20);
  assert.equal(slots[0], 'floor-friend-a1b2c3d4::slot-001');
  assert.equal(slots[19], 'floor-friend-a1b2c3d4::slot-020');
  assert.equal(slots.every((slot) => isValidSlotId(slot, 'friend')), true);

  // Boundary checks: 001 and 020 valid; 000, 021, and 999 invalid
  assert.equal(isValidSlotId(`${friendFloorId}::slot-001`), true);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-020`), true);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-000`), false);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-021`), false);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-999`), false);
});

test('generates unique opaque Friend Floor IDs independent of display order', () => {
  const first = createFriendFloorId();
  const second = createFriendFloorId();
  assert.notEqual(first, second);
  assert.equal(isValidFloorId(first), true);
  assert.equal(isValidFloorId(second), true);

  // Ordinal / display-index strings must be rejected as FloorId tokens
  assert.throws(() => createFriendFloorId('01'), RangeError);
  assert.throws(() => createFriendFloorId('2'), RangeError);
  assert.throws(() => createFriendFloorId('12345678'), RangeError);
  assert.throws(() => createFriendFloorId('UpperCase1'), RangeError);
  assert.throws(() => createFriendFloorId('short1'), RangeError);
  assert.equal(isValidFloorId('floor-friend-01'), false);
  assert.equal(isValidFloorId('floor-friend-02'), false);
  assert.equal(isValidFloorId('floor-friend-12345678'), false);
});

test('validates Ground and Friend Floor discriminated records and preserves identities on reorder', () => {
  const groundRecord: GroundFloorIdentityRecord = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
  };
  assert.equal(isValidFloorIdentityRecord(groundRecord), true);
  assert.doesNotThrow(() => assertValidFloorIdentityRecord(groundRecord));

  const movedGround: GroundFloorIdentityRecord = reorderFloorDisplay(groundRecord, 1);
  assert.equal(movedGround.kind, 'group-ground');
  assert.equal(movedGround.floorId, GROUND_FLOOR_ID);
  assert.equal(movedGround.displayOrder, 1);
  assert.equal(groundRecord.displayOrder, 0);
  assert.equal('friendId' in movedGround, false);

  const friendId = createFriendId('f9e8d7c6');
  const floorId = createFriendFloorId('a1b2c3d4');
  assert.equal(isValidFriendId(friendId), true);
  assert.equal(isValidFriendId('friend-01'), false);

  const originalFloor: FriendFloorIdentityRecord = {
    floorId,
    kind: 'friend',
    displayOrder: 2,
    friendId,
  };
  assert.equal(isValidFloorIdentityRecord(originalFloor), true);
  const originalSlots = buildFloorSlotIds(originalFloor.floorId, originalFloor.kind);

  const movedFloor: FriendFloorIdentityRecord = reorderFloorDisplay(originalFloor, 3);
  const movedSlots = buildFloorSlotIds(movedFloor.floorId, movedFloor.kind);

  assert.equal(movedFloor.displayOrder, 3);
  assert.equal(originalFloor.displayOrder, 2);
  assert.equal(movedFloor.kind, 'friend');
  assert.equal(movedFloor.floorId, originalFloor.floorId);
  assert.equal(movedFloor.friendId, originalFloor.friendId);
  assert.deepEqual(movedSlots, originalSlots);

  // FriendId and FloorId remain distinct identities
  assert.notEqual(String(friendId), String(floorId));
});

test('rejects invalid FloorIdentityRecord combinations even when bypassing TypeScript casts', () => {
  const validFriendFloorId = createFriendFloorId('a1b2c3d4');
  const validFriendId = createFriendId('f9e8d7c6');

  const friendMissingId = {
    floorId: validFriendFloorId,
    kind: 'friend',
    displayOrder: 1,
  } as unknown as FloorIdentityRecord;

  const groundWithFriendId = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
    friendId: validFriendId,
  } as unknown as FloorIdentityRecord;

  const groundWithUndefinedFriendId = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
    friendId: undefined,
  } as unknown as FloorIdentityRecord;

  const groundWithWrongFloorId = {
    floorId: validFriendFloorId,
    kind: 'group-ground',
    displayOrder: 0,
  } as unknown as FloorIdentityRecord;

  const friendUsingGroundFloorId = {
    floorId: GROUND_FLOOR_ID,
    kind: 'friend',
    displayOrder: 1,
    friendId: validFriendId,
  } as unknown as FloorIdentityRecord;

  const friendWithInvalidFriendId = {
    floorId: validFriendFloorId,
    kind: 'friend',
    displayOrder: 1,
    friendId: '01',
  } as unknown as FloorIdentityRecord;

  const malformedKindRecord = {
    floorId: validFriendFloorId,
    kind: 'gallery-other',
    displayOrder: 1,
    friendId: validFriendId,
  } as unknown as FloorIdentityRecord;

  const negativeDisplayOrder = {
    floorId: validFriendFloorId,
    kind: 'friend',
    displayOrder: -1,
    friendId: validFriendId,
  } as unknown as FloorIdentityRecord;

  const fractionalDisplayOrder = {
    floorId: validFriendFloorId,
    kind: 'friend',
    displayOrder: 1.5,
    friendId: validFriendId,
  } as unknown as FloorIdentityRecord;

  assert.throws(() => assertValidFloorIdentityRecord(friendMissingId), /valid distinct FriendId/);
  assert.throws(() => assertValidFloorIdentityRecord(groundWithFriendId), /must not contain a friendId/);
  assert.throws(() => assertValidFloorIdentityRecord(groundWithUndefinedFriendId), /must not contain a friendId/);
  assert.throws(() => assertValidFloorIdentityRecord(groundWithWrongFloorId), /must use floor-ground/);
  assert.throws(() => assertValidFloorIdentityRecord(friendUsingGroundFloorId), /cannot use floor-ground/);
  assert.throws(() => assertValidFloorIdentityRecord(friendWithInvalidFriendId), /valid distinct FriendId/);
  assert.throws(() => assertValidFloorIdentityRecord(malformedKindRecord), /Invalid floor kind/);
  assert.throws(() => assertValidFloorIdentityRecord(negativeDisplayOrder), RangeError);
  assert.throws(() => assertValidFloorIdentityRecord(fractionalDisplayOrder), RangeError);
  assert.throws(() => assertValidFloorIdentityRecord(null), TypeError);
  assert.throws(() => assertValidFloorIdentityRecord([]), TypeError);

  assert.equal(isValidFloorIdentityRecord(friendMissingId), false);
  assert.equal(isValidFloorIdentityRecord(groundWithFriendId), false);
  assert.equal(isValidFloorIdentityRecord(groundWithWrongFloorId), false);
  assert.equal(isValidFloorIdentityRecord(friendUsingGroundFloorId), false);
  assert.equal(isValidFloorIdentityRecord(malformedKindRecord), false);

  // Reordering rejects invalid records and invalid display orders
  assert.throws(() => reorderFloorDisplay(friendMissingId, 2), /valid distinct FriendId/);
  assert.throws(() => reorderFloorDisplay(groundWithFriendId, 2), /must not contain a friendId/);
  assert.throws(
    () =>
      reorderFloorDisplay(
        { floorId: validFriendFloorId, kind: 'friend', displayOrder: 2, friendId: validFriendId },
        -1
      ),
    RangeError
  );
  assert.throws(
    () =>
      reorderFloorDisplay(
        { floorId: validFriendFloorId, kind: 'friend', displayOrder: 2, friendId: validFriendId },
        1.5
      ),
    RangeError
  );
  assert.throws(
    () => getFloorKindFromId('floor-invalid' as FloorIdentityRecord['floorId']),
    RangeError
  );
});

test('rejects invalid FloorId, malformed SlotId patterns, and mismatched floor kinds', () => {
  assert.equal(isValidFloorId(''), false);
  assert.equal(isValidFloorId('floor-unknown'), false);
  assert.equal(isValidFloorId('floor-ground-extra'), false);
  assert.equal(isValidFloorId('floor-friend-'), false);
  assert.equal(isValidFloorId('floor-friend--abcdef1'), false);

  assert.equal(isValidSlotId(''), false);
  assert.equal(isValidSlotId('floor-ground:slot-001'), false);
  assert.equal(isValidSlotId('floor-ground::slot-1'), false);
  assert.equal(isValidSlotId('floor-ground::slot-0001'), false);
  assert.equal(isValidSlotId('floor-ground::slot-abc'), false);
  assert.equal(isValidSlotId('floor-ground::slot-001-extra'), false);
  assert.equal(isValidSlotId('floor-friend-01::slot-001'), false);
  assert.equal(isValidSlotId('floor-ground::slot-001', 'friend'), false);
  assert.equal(isValidSlotId('floor-friend-a1b2c3d4::slot-001', 'group-ground'), false);

  assert.throws(
    () => buildFloorSlotIds(createGroundFloorId(), 'friend'),
    /cannot use floor-ground/
  );
  assert.throws(
    () => buildFloorSlotIds(createFriendFloorId('a1b2c3d4'), 'group-ground'),
    /must use floor-ground/
  );
});

test('keeps all six distinct identifier roles separate and marks modes upcoming', () => {
  const typeNames = DISTINCT_IDENTIFIERS.map((entry) => entry.typeName);
  assert.deepEqual(typeNames, [
    'FloorId',
    'FriendId',
    'SlotId',
    'MediaId',
    'DriveFileId',
    'DriveAccountId',
  ]);
  assert.equal(new Set(typeNames).size, 6);

  // Compile-time distinct branded ID sanity checks
  const mediaId = 'media-01' as MediaId;
  const driveFileId = 'drive-file-01' as DriveFileId;
  const driveAccountId = 'drive-account-01' as DriveAccountId;
  assert.notEqual(String(mediaId), String(driveFileId));
  assert.notEqual(String(driveFileId), String(driveAccountId));

  assert.equal(UPCOMING_MODES.length, 2);
  assert.equal(UPCOMING_MODES.every((mode) => mode.status === 'Upcoming'), true);
});
