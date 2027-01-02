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
  type FloorId,
  type FloorIdentityRecord,
  type FriendFloorId,
  type FriendFloorIdentityRecord,
  getFixedSlotCountForFloor,
  getFloorKindFromId,
  GROUND_FLOOR_ID,
  type GroundFloorId,
  type GroundFloorIdentityRecord,
  isValidFloorId,
  isValidFloorIdentityRecord,
  isValidFriendFloorId,
  isValidFriendId,
  isValidGroundFloorId,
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
  const groundId: GroundFloorId = createGroundFloorId();
  assert.equal(groundId, 'floor-ground');
  assert.equal(isValidGroundFloorId(groundId), true);
  assert.equal(isValidFriendFloorId(groundId), false);
  assert.equal(isValidFloorId(groundId), true);

  const slots = buildFloorSlotIds(groundId, 'group-ground');
  assert.equal(slots.length, 100);
  assert.equal(new Set(slots).size, 100);
  assert.equal(slots[0], 'floor-ground::slot-001');
  assert.equal(slots[99], 'floor-ground::slot-100');
  assert.equal(slots.every((slot) => isValidSlotId(slot, 'group-ground')), true);

  assert.equal(isValidSlotId('floor-ground::slot-001'), true);
  assert.equal(isValidSlotId('floor-ground::slot-100'), true);
  assert.equal(isValidSlotId('floor-ground::slot-000'), false);
  assert.equal(isValidSlotId('floor-ground::slot-101'), false);
  assert.equal(isValidSlotId('floor-ground::slot-999'), false);
});

test('Friend Floor generates exactly 20 unique, stable SlotIds with valid boundaries', () => {
  const friendFloorId: FriendFloorId = createFriendFloorId('a1b2c3d4');
  assert.equal(friendFloorId, 'floor-friend-a1b2c3d4');
  assert.equal(isValidFriendFloorId(friendFloorId), true);
  assert.equal(isValidGroundFloorId(friendFloorId), false);
  assert.equal(isValidFloorId(friendFloorId), true);

  const slots = buildFloorSlotIds(friendFloorId, 'friend');
  assert.equal(slots.length, 20);
  assert.equal(new Set(slots).size, 20);
  assert.equal(slots[0], 'floor-friend-a1b2c3d4::slot-001');
  assert.equal(slots[19], 'floor-friend-a1b2c3d4::slot-020');
  assert.equal(slots.every((slot) => isValidSlotId(slot, 'friend')), true);

  assert.equal(isValidSlotId(`${friendFloorId}::slot-001`), true);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-020`), true);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-000`), false);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-021`), false);
  assert.equal(isValidSlotId(`${friendFloorId}::slot-999`), false);
});

test('generates unique opaque Friend Floor IDs independent of display order', () => {
  const first: FriendFloorId = createFriendFloorId();
  const second: FriendFloorId = createFriendFloorId();
  assert.notEqual(first, second);
  assert.equal(isValidFloorId(first), true);
  assert.equal(isValidFloorId(second), true);

  assert.throws(() => createFriendFloorId('01'), RangeError);
  assert.throws(() => createFriendFloorId('2'), RangeError);
  assert.throws(() => createFriendFloorId('12345678'), RangeError);
  assert.throws(() => createFriendFloorId('UpperCase1'), RangeError);
  assert.throws(() => createFriendFloorId('short1'), RangeError);
  assert.equal(isValidFloorId('floor-friend-01'), false);
  assert.equal(isValidFloorId('floor-friend-02'), false);
  assert.equal(isValidFloorId('floor-friend-12345678'), false);
});

test('enforces compile-time separation between GroundFloorId, FriendFloorId, and FloorId', () => {
  const groundId: GroundFloorId = createGroundFloorId();
  const friendFloorId: FriendFloorId = createFriendFloorId('a1b2c3d4');
  const friendId = createFriendId('f9e8d7c6');

  // Both specialized IDs remain assignable to the FloorId union.
  const unionFromGround: FloorId = groundId;
  const unionFromFriend: FloorId = friendFloorId;
  assert.equal(unionFromGround, GROUND_FLOOR_ID);
  assert.equal(unionFromFriend, friendFloorId);

  const invalidGroundOnFriendRecord: FriendFloorIdentityRecord = {
    // @ts-expect-error GroundFloorId cannot be assigned to FriendFloorIdentityRecord.floorId
    floorId: groundId,
    kind: 'friend',
    displayOrder: 1,
    friendId,
  };

  const invalidFriendOnGroundRecord: GroundFloorIdentityRecord = {
    // @ts-expect-error FriendFloorId cannot be assigned to GroundFloorIdentityRecord.floorId
    floorId: friendFloorId,
    kind: 'group-ground',
    displayOrder: 0,
  };

  // @ts-expect-error FriendFloorIdentityRecord requires FriendId
  const invalidFriendMissingFriendId: FriendFloorIdentityRecord = {
    floorId: friendFloorId,
    kind: 'friend',
    displayOrder: 1,
  };

  const invalidGroundWithFriendId: GroundFloorIdentityRecord = {
    floorId: groundId,
    kind: 'group-ground',
    displayOrder: 0,
    // @ts-expect-error GroundFloorIdentityRecord forbids friendId
    friendId,
  };

  // @ts-expect-error exactOptionalPropertyTypes forbids an explicit undefined friendId
  const invalidGroundWithUndefinedFriendId: GroundFloorIdentityRecord = {
    floorId: groundId,
    kind: 'group-ground',
    displayOrder: 0,
    friendId: undefined,
  };

  const invalidGroundNonZeroOrder: GroundFloorIdentityRecord = {
    floorId: groundId,
    kind: 'group-ground',
    // @ts-expect-error GroundFloorIdentityRecord displayOrder must be literal 0
    displayOrder: 1,
  };

  // Broad FloorId cannot be assigned directly to either specialized record.
  const checkBroadRejection = (broadFloorId: FloorId): FriendFloorIdentityRecord => ({
    // @ts-expect-error Unnarrowed FloorId cannot be assigned to FriendFloorId
    floorId: broadFloorId,
    kind: 'friend',
    displayOrder: 1,
    friendId,
  });
  const invalidBroadOnFriendRecord = checkBroadRejection(unionFromFriend);

  // Runtime guards still catch every bypassed compile-time error.
  assert.equal(isValidFloorIdentityRecord(invalidGroundOnFriendRecord), false);
  assert.equal(isValidFloorIdentityRecord(invalidFriendOnGroundRecord), false);
  assert.equal(isValidFloorIdentityRecord(invalidFriendMissingFriendId), false);
  assert.equal(isValidFloorIdentityRecord(invalidGroundWithFriendId), false);
  assert.equal(isValidFloorIdentityRecord(invalidGroundWithUndefinedFriendId), false);
  assert.equal(isValidFloorIdentityRecord(invalidGroundNonZeroOrder), false);
  assert.equal(isValidFloorIdentityRecord(invalidBroadOnFriendRecord), true);
});

test('keeps Ground Floor permanently at displayOrder 0 and rejects moving it', () => {
  const groundRecord: GroundFloorIdentityRecord = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
  };
  assert.equal(isValidFloorIdentityRecord(groundRecord), true);
  assert.doesNotThrow(() => assertValidFloorIdentityRecord(groundRecord));

  // Moving Ground Floor away from displayOrder 0 must be rejected.
  assert.throws(() => reorderFloorDisplay(groundRecord, 1), RangeError);
  assert.throws(() => reorderFloorDisplay(groundRecord, -1), RangeError);
  assert.throws(() => reorderFloorDisplay(groundRecord, 0.5), RangeError);
  assert.throws(() => reorderFloorDisplay(groundRecord, -0), RangeError);

  // Keeping Ground Floor at 0 returns a non-mutated copy preserving invariants.
  const unchangedGround = reorderFloorDisplay(groundRecord, 0);
  assert.notEqual(unchangedGround, groundRecord);
  assert.equal(unchangedGround.kind, 'group-ground');
  assert.equal(unchangedGround.floorId, GROUND_FLOOR_ID);
  assert.equal(unchangedGround.displayOrder, 0);
  assert.equal('friendId' in unchangedGround, false);
});

test('reorders Friend Floors cleanly while preserving FloorId, FriendId, SlotIds, and rejecting invalid orders', () => {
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

  assert.notEqual(movedFloor, originalFloor);
  assert.equal(movedFloor.displayOrder, 3);
  assert.equal(originalFloor.displayOrder, 2);
  assert.equal(movedFloor.kind, 'friend');
  assert.equal(movedFloor.floorId, originalFloor.floorId);
  assert.equal(movedFloor.friendId, originalFloor.friendId);
  assert.deepEqual(movedSlots, originalSlots);

  // Friend Floor displayOrder must be a positive integer (>= 1).
  assert.throws(() => reorderFloorDisplay(originalFloor, 0), RangeError);
  assert.throws(() => reorderFloorDisplay(originalFloor, -1), RangeError);
  assert.throws(() => reorderFloorDisplay(originalFloor, 1.5), RangeError);
  assert.throws(() => reorderFloorDisplay(originalFloor, Number.NaN), RangeError);
  assert.throws(() => reorderFloorDisplay(originalFloor, Number.POSITIVE_INFINITY), RangeError);
  assert.throws(() => reorderFloorDisplay(originalFloor, Number.MAX_SAFE_INTEGER + 1), RangeError);
});

test('domain guards reject non-string and invalid-kind runtime inputs instead of coercing them', () => {
  const boxedFriendId = new String('friend-f9e8d7c6');
  const boxedFriendFloorId = new String('floor-friend-a1b2c3d4');
  const boxedSlotId = new String('floor-ground::slot-001');
  const boxedToken = new String('a1b2c3d4');

  assert.equal(isValidFriendId(boxedFriendId), false);
  assert.equal(isValidFriendFloorId(boxedFriendFloorId), false);
  assert.equal(isValidFloorId(boxedFriendFloorId), false);
  assert.equal(isValidSlotId(boxedSlotId), false);
  assert.throws(() => createFriendFloorId(boxedToken as unknown as string), RangeError);
  assert.throws(() => createFriendId(boxedToken as unknown as string), RangeError);

  assert.throws(() => getFixedSlotCountForFloor('gallery-other' as never), RangeError);
  assert.throws(() => buildFloorSlotIds(GROUND_FLOOR_ID, 'gallery-other' as never), RangeError);
  assert.throws(() => buildFloorSlotIds(createFriendFloorId('a1b2c3d4'), 'gallery-other' as never), RangeError);
  assert.equal(isValidSlotId('floor-ground::slot-001', 'gallery-other' as never), false);

  const inheritedGround = Object.assign(Object.create({ friendId: createFriendId('f9e8d7c6') }), {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
  });
  assert.equal(isValidFloorIdentityRecord(inheritedGround), false);
});

test('generated Friend tokens skip UUIDs without a letter, and reordering widens literal displayOrder', () => {
  const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  let calls = 0;
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      randomUUID: () => {
        calls++;
        return calls === 1 ? '00000000-0000-4000-8000-000000000000' : '12345678-90ab-4cde-8f01-23456789abcd';
      },
    },
  });
  try {
    const generated = createFriendFloorId();
    assert.equal(calls, 2);
    assert.equal(generated, 'floor-friend-1234567890ab4cde8f0123456789abcd');
    assert.equal(isValidFriendFloorId(generated), true);
  } finally {
    if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
  }

  const narrowFloor = {
    floorId: createFriendFloorId('a1b2c3d4'),
    kind: 'friend' as const,
    displayOrder: 1 as const,
    friendId: createFriendId('f9e8d7c6'),
    wingLabel: 'North Wing',
  };
  const reordered = reorderFloorDisplay(narrowFloor, 2);
  assert.equal(reordered.displayOrder, 2);
  assert.equal(reordered.wingLabel, 'North Wing');
  // @ts-expect-error reordering must not claim the old literal displayOrder type is preserved
  const staleLiteralOrder: 1 = reordered.displayOrder;
  assert.equal(staleLiteralOrder, 2);
});

test('reorderFloorDisplay preserves additional properties on extended records without mutation', () => {
  interface ExtendedFriendFloor extends FriendFloorIdentityRecord {
    readonly wingLabel: string;
    readonly isPublished: boolean;
  }

  interface ExtendedGroundFloor extends GroundFloorIdentityRecord {
    readonly wingLabel: string;
  }

  const extendedFriend: ExtendedFriendFloor = {
    floorId: createFriendFloorId('c3d4e5f6'),
    kind: 'friend',
    displayOrder: 1,
    friendId: createFriendId('d4e5f6a7'),
    wingLabel: 'East Wing',
    isPublished: true,
  };

  const movedFriend: ExtendedFriendFloor = reorderFloorDisplay(extendedFriend, 4);
  assert.notEqual(movedFriend, extendedFriend);
  assert.equal(movedFriend.displayOrder, 4);
  assert.equal(extendedFriend.displayOrder, 1);
  assert.equal(movedFriend.floorId, extendedFriend.floorId);
  assert.equal(movedFriend.friendId, extendedFriend.friendId);
  assert.equal(movedFriend.kind, 'friend');
  assert.equal(movedFriend.wingLabel, 'East Wing');
  assert.equal(movedFriend.isPublished, true);

  const extendedGround: ExtendedGroundFloor = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 0,
    wingLabel: 'Main Hall',
  };

  const preservedGround: ExtendedGroundFloor = reorderFloorDisplay(extendedGround, 0);
  assert.notEqual(preservedGround, extendedGround);
  assert.equal(preservedGround.displayOrder, 0);
  assert.equal(preservedGround.floorId, GROUND_FLOOR_ID);
  assert.equal(preservedGround.kind, 'group-ground');
  assert.equal(preservedGround.wingLabel, 'Main Hall');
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

  const groundWithNonZeroOrder = {
    floorId: GROUND_FLOOR_ID,
    kind: 'group-ground',
    displayOrder: 1,
  } as unknown as FloorIdentityRecord;

  const friendWithZeroOrder = {
    floorId: validFriendFloorId,
    kind: 'friend',
    displayOrder: 0,
    friendId: validFriendId,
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
  assert.throws(() => assertValidFloorIdentityRecord(groundWithNonZeroOrder), /must always be 0/);
  assert.throws(() => assertValidFloorIdentityRecord(friendWithZeroOrder), /positive integer/);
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
  assert.equal(isValidFloorIdentityRecord(groundWithNonZeroOrder), false);
  assert.equal(isValidFloorIdentityRecord(friendWithZeroOrder), false);
  assert.equal(isValidFloorIdentityRecord(friendUsingGroundFloorId), false);
  assert.equal(isValidFloorIdentityRecord(malformedKindRecord), false);

  assert.throws(() => reorderFloorDisplay(friendMissingId, 2), /valid distinct FriendId/);
  assert.throws(() => reorderFloorDisplay(groundWithFriendId, 0), /must not contain a friendId/);
  assert.throws(() => reorderFloorDisplay(groundWithNonZeroOrder, 0), /must always be 0/);
  assert.throws(
    () => getFloorKindFromId('floor-invalid' as FloorId),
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

  const mediaId = 'media-01' as MediaId;
  const driveFileId = 'drive-file-01' as DriveFileId;
  const driveAccountId = 'drive-account-01' as DriveAccountId;
  assert.notEqual(String(mediaId), String(driveFileId));
  assert.notEqual(String(driveFileId), String(driveAccountId));

  assert.equal(UPCOMING_MODES.length, 2);
  assert.equal(UPCOMING_MODES.every((mode) => mode.status === 'Upcoming'), true);
});
