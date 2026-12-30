import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFriendFloorId,
  GROUND_FLOOR_ID,
  isValidSlotId,
} from '../../config/museumFoundation';
import { buildFriendFloorLayout } from './friendFloorLayout';
import {
  GROUND_FLOOR_SLOT_LAYOUT,
  GROUND_FLOOR_ZONE_SUMMARY,
} from './groundFloorLayout';
import { isFiniteVec3, isUnitVector } from './museumCoordinates';
import { EXTERIOR_DIMS, STAIRCASE_DIMS, ELEVATIONS } from './museumDimensions';

function hasDuplicatePosition(
  slots: readonly {
    readonly zoneId: string;
    readonly position: { readonly x: number; readonly y: number; readonly z: number };
    readonly normal: { readonly x: number; readonly y: number; readonly z: number };
  }[],
  minSpacing = 1.5
): boolean {
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      const dist = Math.hypot(
        a.position.x - b.position.x,
        a.position.y - b.position.y,
        a.position.z - b.position.z
      );
      if (dist >= minSpacing) {
        continue;
      }
      // Opposite sides of a shared dividing wall are valid only across different zones
      const normalDot =
        a.normal.x * b.normal.x +
        a.normal.y * b.normal.y +
        a.normal.z * b.normal.z;
      const separatedByWall = a.zoneId !== b.zoneId && normalDot < -0.99 && dist >= 0.7;
      if (!separatedByWall) {
        return true;
      }
    }
  }
  return false;
}

test('Ground Floor layout generates exactly 100 unique valid slots across 5 connected zones', () => {
  assert.equal(GROUND_FLOOR_SLOT_LAYOUT.length, 100);
  const uniqueIds = new Set(GROUND_FLOOR_SLOT_LAYOUT.map((s) => s.slotId));
  assert.equal(uniqueIds.size, 100);

  for (const slot of GROUND_FLOOR_SLOT_LAYOUT) {
    assert.equal(slot.floorId, GROUND_FLOOR_ID);
    assert.equal(isValidSlotId(slot.slotId, 'group-ground'), true);
    assert.equal(isFiniteVec3(slot.position), true);
    assert.equal(Number.isFinite(slot.rotationY), true);
    assert.equal(isUnitVector(slot.normal), true);
  }

  // Verify zone distribution sums cleanly to 100
  assert.deepEqual(GROUND_FLOOR_ZONE_SUMMARY, {
    'grand-hall': 20,
    'first-gallery': 20,
    'west-gallery': 20,
    'east-gallery': 20,
    'north-salon': 20,
  });

  // Zero overlapping or duplicate slot coordinates (minimum spacing >= 1.2m)
  assert.equal(hasDuplicatePosition(GROUND_FLOOR_SLOT_LAYOUT, 1.5), false);
});

test('Friend Floor template generates exactly 20 deterministic unique valid slots', () => {
  const friendFloorId = createFriendFloorId('b2c3d4e5');
  const firstRun = buildFriendFloorLayout(friendFloorId);
  const secondRun = buildFriendFloorLayout(friendFloorId);

  assert.equal(firstRun.length, 20);
  assert.deepEqual(firstRun, secondRun);

  const uniqueIds = new Set(firstRun.map((s) => s.slotId));
  assert.equal(uniqueIds.size, 20);

  for (const slot of firstRun) {
    assert.equal(slot.floorId, friendFloorId);
    assert.equal(slot.zoneId, 'friend-gallery');
    assert.equal(isValidSlotId(slot.slotId, 'friend'), true);
    assert.equal(isFiniteVec3(slot.position), true);
    assert.equal(Number.isFinite(slot.rotationY), true);
    assert.equal(isUnitVector(slot.normal), true);
  }

  assert.equal(hasDuplicatePosition(firstRun, 1.5), false);

  // Rejects invalid / Ground Floor IDs at runtime
  assert.throws(
    () => buildFriendFloorLayout(GROUND_FLOOR_ID as unknown as typeof friendFloorId),
    RangeError
  );
  assert.throws(
    () => buildFriendFloorLayout('floor-friend-01' as typeof friendFloorId),
    RangeError
  );
});

test('architectural elevations align physically with entrance and internal staircases', () => {
  const exteriorClimb = EXTERIOR_DIMS.stairsStepCount * EXTERIOR_DIMS.stairsRiser;
  assert.ok(Math.abs(exteriorClimb - ELEVATIONS.groundFloorY) < 1e-6);

  const lowerClimb = STAIRCASE_DIMS.lowerStepCount * STAIRCASE_DIMS.riser;
  assert.ok(Math.abs(ELEVATIONS.groundFloorY + lowerClimb - STAIRCASE_DIMS.midLandingY) < 1e-6);

  const upperClimb = STAIRCASE_DIMS.upperStepCount * STAIRCASE_DIMS.riser;
  assert.ok(Math.abs(STAIRCASE_DIMS.midLandingY + upperClimb - ELEVATIONS.upperFloorY) < 1e-6);

  const stairRunEnd =
    EXTERIOR_DIMS.stairsStartZ - EXTERIOR_DIMS.stairsStepCount * EXTERIOR_DIMS.stairsTread;
  assert.ok(Math.abs(stairRunEnd - EXTERIOR_DIMS.porticoFrontZ) < 1e-6);
});
