import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFloorSlotIds,
  createFriendFloorId,
  createGroundFloorId,
  DISTINCT_IDENTIFIERS,
  getFixedSlotCountForFloor,
  isValidFloorId,
  isValidSlotId,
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

test('Ground Floor generates exactly 100 unique, stable SlotIds', () => {
  const groundId = createGroundFloorId();
  assert.equal(groundId, 'floor-ground');
  assert.equal(isValidFloorId(groundId), true);

  const slots = buildFloorSlotIds(groundId, 'group-ground');
  assert.equal(slots.length, 100);
  assert.equal(new Set(slots).size, 100);
  assert.equal(slots[0], 'floor-ground::slot-001');
  assert.equal(slots[99], 'floor-ground::slot-100');
  assert.equal(slots.every((slot) => isValidSlotId(slot)), true);
});

test('Friend Floor generates exactly 20 unique, stable SlotIds', () => {
  const friendId = createFriendFloorId(1);
  assert.equal(friendId, 'floor-friend-01');
  assert.equal(isValidFloorId(friendId), true);

  const slots = buildFloorSlotIds(friendId, 'friend');
  assert.equal(slots.length, 20);
  assert.equal(new Set(slots).size, 20);
  assert.equal(slots[0], 'floor-friend-01::slot-001');
  assert.equal(slots[19], 'floor-friend-01::slot-020');
  assert.equal(slots.every((slot) => isValidSlotId(slot)), true);
});

test('rejects invalid floor index or mismatched floor kind', () => {
  assert.throws(() => createFriendFloorId(0), RangeError);
  assert.throws(() => createFriendFloorId(1.5), RangeError);
  assert.throws(
    () => buildFloorSlotIds(createGroundFloorId(), 'friend'),
    /cannot use floor-ground/
  );
  assert.throws(
    () => buildFloorSlotIds(createFriendFloorId(2), 'group-ground'),
    /must use floor-ground/
  );
});

test('keeps all four core identifier roles distinct and marks modes upcoming', () => {
  const typeNames = DISTINCT_IDENTIFIERS.map((entry) => entry.typeName);
  assert.deepEqual(typeNames, ['FloorId', 'SlotId', 'MediaId', 'DriveFileId']);
  assert.equal(new Set(typeNames).size, 4);

  assert.equal(UPCOMING_MODES.length, 2);
  assert.equal(UPCOMING_MODES.every((mode) => mode.status === 'Upcoming'), true);
});
