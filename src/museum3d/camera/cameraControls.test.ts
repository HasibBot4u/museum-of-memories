import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  CAMERA_CLEARANCE,
  CAMERA_TARGET_BOUNDS,
  MUSEUM_CAMERA_BLOCKERS,
  buildSafeTransitionPath,
  constrainCameraPosition,
  distance,
  getCameraMinFloorY,
  isPointBlocked,
  isSafeCameraTarget,
  segmentFirstHit,
  type TransitionWaypoint,
} from './cameraCollision';
import {
  CAMERA_NEAR_PLANE,
  CAMERA_POSITION_BOUNDS,
  DEFAULT_ORBIT_RADIUS,
  LOOK_PITCH_LIMIT,
  LOOK_TARGET_DISTANCE,
  ORBIT_ABSOLUTE_MIN_RADIUS,
  ORBIT_MAX_RADIUS,
  ORBIT_MAX_STEP_RAD,
  ORBIT_PITCH_MAX,
  ORBIT_PITCH_MIN,
  ORBIT_PULL_IN_RATE,
  ORBIT_RADIUS_RECOVERY_RATE,
  addScaled,
  anglesFromDirection,
  clampLookPitch,
  clampOrbitPitch,
  clampPitchForMode,
  createOrbitState,
  effectivePresetFov,
  findSafeLookTarget,
  forwardFromAngles,
  freeStateFromPose,
  isWithinCameraPositionBounds,
  maxDistanceInsideBounds,
  moveCameraAlongView,
  normalizeAngle,
  poseFromFreeState,
  resolveOrbitPosition,
  rotateCamera,
  setCameraControlMode,
  strafeCamera,
  zoomOrbitCamera,
  type CameraControlMode,
  type FreeCameraState,
} from './cameraControls';
import {
  DEVELOPER_CAMERA_PRESETS,
  type CameraPreset,
  type Vec3Tuple,
} from '../layout/museumCoordinates';
import { ELEVATIONS, GRAND_HALL_DIMS } from '../layout/museumDimensions';

const p = (x: number, y: number, z: number): Vec3Tuple => ({ x, y, z });

function lookState(position: Vec3Tuple, yaw: number, pitch: number): FreeCameraState {
  return { position, yaw, pitch, mode: 'look', orbit: null };
}

function assertCameraSafe(state: FreeCameraState, label: string): void {
  assert.ok(
    [state.position.x, state.position.y, state.position.z, state.yaw, state.pitch].every(Number.isFinite),
    `${label}: camera state must be finite`
  );
  assert.equal(
    isPointBlocked(state.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE),
    false,
    `${label}: lens entered a blocker at ${JSON.stringify(state.position)}`
  );
  assert.equal(
    isWithinCameraPositionBounds(state.position),
    true,
    `${label}: lens left inspection bounds at ${JSON.stringify(state.position)}`
  );
  const pose = poseFromFreeState(state);
  assert.ok(
    isSafeCameraTarget(pose.target),
    `${label}: aim/pivot target is unsafe at ${JSON.stringify(pose.target)}`
  );
  if (state.mode === 'orbit') {
    assert.ok(state.orbit, `${label}: orbit mode must carry an orbit state`);
    const radius = distance(state.position, state.orbit.pivot);
    assert.ok(
      radius >= ORBIT_ABSOLUTE_MIN_RADIUS - 1e-6,
      `${label}: orbit radius ${radius.toFixed(4)} below absolute minimum`
    );
    assert.ok(
      radius <= state.orbit.desiredRadius + 1e-6,
      `${label}: orbit radius ${radius.toFixed(4)} exceeds desired ${state.orbit.desiredRadius.toFixed(4)}`
    );
    assert.ok(
      state.orbit.desiredRadius >= ORBIT_ABSOLUTE_MIN_RADIUS - 1e-9 &&
        state.orbit.desiredRadius <= ORBIT_MAX_RADIUS + 1e-9,
      `${label}: desired radius ${state.orbit.desiredRadius} outside supported range`
    );
  } else {
    assert.equal(state.orbit, null, `${label}: look mode must not carry an orbit state`);
  }
}

function assertChordSafe(before: FreeCameraState, after: FreeCameraState, label: string): void {
  if (distance(before.position, after.position) <= 1e-6) return;
  const hit = segmentFirstHit(before.position, after.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE);
  assert.equal(hit, null, `${label}: lens chord clipped ${hit?.blockerId}`);
}

/**
 * Verify one incremental orbit rotation step (angle <= ORBIT_MAX_STEP_RAD): safety,
 * chord clearance, bounded radial growth/shrink while the pivot stays fixed, and an
 * in-place re-anchor (never a positional teleport) when the chord is blocked.
 */
function assertIncrementalOrbitStep(before: FreeCameraState, after: FreeCameraState, label: string): void {
  assertCameraSafe(after, label);
  assertChordSafe(before, after, label);
  if (before.mode !== 'orbit' || after.mode !== 'orbit' || !before.orbit || !after.orbit) return;
  const moved = distance(before.position, after.position);
  const pivotShift = distance(before.orbit.pivot, after.orbit.pivot);
  const radiusBefore = distance(before.position, before.orbit.pivot);
  const radiusAfter = distance(after.position, after.orbit.pivot);
  if (pivotShift <= 1e-9) {
    const growthLimit = Math.max(0.02, radiusBefore * ORBIT_RADIUS_RECOVERY_RATE) + 1e-6;
    assert.ok(
      radiusAfter - radiusBefore <= growthLimit,
      `${label}: radial growth ${(radiusAfter - radiusBefore).toFixed(4)} exceeded smooth limit ${growthLimit.toFixed(4)}`
    );
    const shrinkLimit = radiusBefore * ORBIT_PULL_IN_RATE + 1e-6;
    assert.ok(
      radiusBefore - radiusAfter <= shrinkLimit,
      `${label}: radial pull-in ${(radiusBefore - radiusAfter).toFixed(4)} exceeded limit ${shrinkLimit.toFixed(4)}`
    );
  } else {
    assert.ok(
      moved <= 1e-9,
      `${label}: blocked chord re-anchored with a ${moved.toFixed(4)}m positional jump`
    );
  }
}

function directionDelta(a: FreeCameraState, b: FreeCameraState): number {
  const first = forwardFromAngles(a.yaw, a.pitch);
  const second = forwardFromAngles(b.yaw, b.pitch);
  return Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z);
}

function moveWithProof(
  start: FreeCameraState,
  travel: number,
  steps: number,
  label: string
): FreeCameraState {
  let state = start;
  assertCameraSafe(state, `${label}: start`);
  for (let step = 0; step < steps; step++) {
    const next = moveCameraAlongView(state, travel);
    assertCameraSafe(next, `${label}: step ${step}`);
    assertChordSafe(state, next, `${label}: step ${step}`);
    state = next;
  }
  return state;
}

test('camera math helpers and inspection bounds remain internally consistent', () => {
  assert.equal(LOOK_PITCH_LIMIT, 1.4);
  assert.equal(ORBIT_PITCH_MIN, -LOOK_PITCH_LIMIT);
  assert.equal(ORBIT_PITCH_MAX, LOOK_PITCH_LIMIT);
  assert.ok(ORBIT_MAX_STEP_RAD > 0 && ORBIT_MAX_STEP_RAD <= 0.06);
  assert.equal(clampLookPitch(2), LOOK_PITCH_LIMIT);
  assert.equal(clampLookPitch(-2), -LOOK_PITCH_LIMIT);
  assert.equal(clampLookPitch(0.5), 0.5);
  assert.equal(clampOrbitPitch(2), ORBIT_PITCH_MAX);
  assert.equal(clampOrbitPitch(-2), ORBIT_PITCH_MIN);
  for (const mode of ['look', 'orbit'] as const) {
    assert.equal(clampPitchForMode(mode, 9), LOOK_PITCH_LIMIT);
    assert.equal(clampPitchForMode(mode, -9), -LOOK_PITCH_LIMIT);
    assert.equal(clampPitchForMode(mode, 0.25), 0.25);
  }

  for (const [input, expected] of [
    [0, 0],
    [Math.PI / 2, Math.PI / 2],
    [(3 * Math.PI) / 2, -Math.PI / 2],
    [(-3 * Math.PI) / 2, Math.PI / 2],
    [5 * Math.PI, Math.PI],
  ] as const) {
    assert.ok(Math.abs(normalizeAngle(input) - expected) < 1e-9);
  }
  assert.deepEqual(anglesFromDirection(p(0, 0, 0)), { yaw: 0, pitch: 0 });
  for (const yaw of [0, 0.3, 1.2, Math.PI, -Math.PI / 2, -2.5]) {
    for (const pitch of [-1.4, -0.5, 0, 0.7, 1.4]) {
      const forward = forwardFromAngles(yaw, pitch);
      assert.ok(Math.abs(Math.hypot(forward.x, forward.y, forward.z) - 1) < 1e-12);
      const angles = anglesFromDirection(forward);
      assert.ok(Math.abs(normalizeAngle(angles.yaw - yaw)) < 1e-9);
      assert.ok(Math.abs(angles.pitch - pitch) < 1e-9);
    }
  }
  const north = forwardFromAngles(0, 0);
  assert.ok(Math.abs(north.x) < 1e-12 && Math.abs(north.y) < 1e-12 && Math.abs(north.z + 1) < 1e-12);
  const east = forwardFromAngles(Math.PI / 2, 0);
  assert.ok(Math.abs(east.x - 1) < 1e-12 && Math.abs(east.y) < 1e-12 && Math.abs(east.z) < 1e-12);

  assert.ok(CAMERA_POSITION_BOUNDS.minX > CAMERA_TARGET_BOUNDS.minX);
  assert.ok(CAMERA_POSITION_BOUNDS.maxX < CAMERA_TARGET_BOUNDS.maxX);
  assert.ok(CAMERA_POSITION_BOUNDS.minY > CAMERA_TARGET_BOUNDS.minY);
  assert.ok(CAMERA_POSITION_BOUNDS.maxY < CAMERA_TARGET_BOUNDS.maxY);
  assert.ok(CAMERA_POSITION_BOUNDS.minZ > CAMERA_TARGET_BOUNDS.minZ);
  assert.ok(CAMERA_POSITION_BOUNDS.maxZ < CAMERA_TARGET_BOUNDS.maxZ);
  assert.equal(isWithinCameraPositionBounds(p(0, 3.4, 0)), true);
  assert.equal(
    isWithinCameraPositionBounds(
      p(CAMERA_POSITION_BOUNDS.minX, CAMERA_POSITION_BOUNDS.minY, CAMERA_POSITION_BOUNDS.minZ)
    ),
    true
  );
  assert.equal(
    isWithinCameraPositionBounds(
      p(CAMERA_POSITION_BOUNDS.maxX, CAMERA_POSITION_BOUNDS.maxY, CAMERA_POSITION_BOUNDS.maxZ)
    ),
    true
  );
  for (const outside of [
    p(CAMERA_POSITION_BOUNDS.minX - 0.01, 3.4, 0),
    p(CAMERA_POSITION_BOUNDS.maxX + 0.01, 3.4, 0),
    p(0, CAMERA_POSITION_BOUNDS.minY - 0.01, 0),
    p(0, CAMERA_POSITION_BOUNDS.maxY + 0.01, 0),
    p(0, 3.4, CAMERA_POSITION_BOUNDS.minZ - 0.01),
    p(0, 3.4, CAMERA_POSITION_BOUNDS.maxZ + 0.01),
    p(Number.NaN, 3.4, 0),
    p(0, Number.POSITIVE_INFINITY, 0),
  ]) {
    assert.equal(isWithinCameraPositionBounds(outside), false);
  }

  assert.ok(Math.abs(maxDistanceInsideBounds(p(0, 3.4, 0), p(0, 0, 1), CAMERA_POSITION_BOUNDS, 100) - 47) < 1e-9);
  assert.ok(Math.abs(maxDistanceInsideBounds(p(0, 3.4, 0), p(0, 0, -1), CAMERA_POSITION_BOUNDS, 100) - 41.5) < 1e-9);
  assert.ok(Math.abs(maxDistanceInsideBounds(p(33.8, 17.8, 46.8), p(1, 0, 0), CAMERA_POSITION_BOUNDS, 5) - 0.2) < 1e-9);
  assert.equal(maxDistanceInsideBounds(p(100, 3.4, 0), p(1, 0, 0), CAMERA_POSITION_BOUNDS, 5), 0);
  assert.equal(maxDistanceInsideBounds(p(0, 3.4, 0), p(0, 0, 0), CAMERA_POSITION_BOUNDS, 3), 3);
  assert.equal(maxDistanceInsideBounds(p(0, 3.4, 0), p(0, 0, 1), CAMERA_POSITION_BOUNDS, 0), 0);

  assert.equal(effectivePresetFov(54, 16 / 9), 54);
  assert.equal(effectivePresetFov(54, 1.6), 54);
  assert.equal(effectivePresetFov(54, 4 / 3), 54);
  assert.equal(effectivePresetFov(54, 1), 54);
  assert.ok(Math.abs(effectivePresetFov(54, 9 / 16) - 60.3636363636) < 1e-6);
  assert.ok(Math.abs(effectivePresetFov(54, 9 / 19.5) - 61.8321678322) < 1e-6);
  assert.equal(effectivePresetFov(66, 9 / 16), 72);
  assert.equal(effectivePresetFov(66, 9 / 19.5), 72);
  assert.equal(effectivePresetFov(80, 16 / 9), 72);
  assert.equal(effectivePresetFov(54, 0), 54);
  assert.equal(effectivePresetFov(54, -1), 54);
  assert.equal(effectivePresetFov(54, Number.NaN), 54);
  assert.ok(Number.isNaN(effectivePresetFov(Number.NaN, 16 / 9)));
});

test('Look mode rotates freely in place beside walls, ceilings and floors without jamming', () => {
  const starts = [
    { name: 'near corner', position: p(11.15, 3.4, 7.1), yaw: Math.PI / 2, pitch: 0 },
    { name: 'south wall', position: p(0, 3.4, 7.6), yaw: Math.PI, pitch: 0 },
    { name: 'gallery floor', position: p(0, 1.53, -16), yaw: 0, pitch: -1.3 },
    { name: 'gallery ceiling', position: p(0, 6.29, -16), yaw: 0, pitch: 1.3 },
    { name: 'world bounds corner', position: p(33.8, 17.8, 46.8), yaw: 0, pitch: 0 },
  ];
  for (const start of starts) {
    let state = lookState(start.position, start.yaw, start.pitch);
    assertCameraSafe(state, `${start.name}: start`);
    assert.equal(isPointBlocked(start.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE), false);
    let yawTravel = 0;
    for (let step = 0; step < 126; step++) {
      const next = rotateCamera(state, 0.05, 0);
      const deltaYaw = normalizeAngle(next.yaw - state.yaw);
      assert.ok(
        Math.abs(deltaYaw - 0.05) < 1e-9,
        `${start.name}: Look yaw step ${step} was blocked (delta ${deltaYaw})`
      );
      assert.equal(distance(next.position, start.position), 0, `${start.name}: Look rotation must not move the lens`);
      assertCameraSafe(next, `${start.name}: yaw step ${step}`);
      yawTravel += deltaYaw;
      state = next;
    }
    assert.ok(Math.abs(yawTravel - 126 * 0.05) < 1e-9, `${start.name}: full Look circle must not be blocked by walls`);

    let up = state;
    for (let step = 0; step < 60; step++) {
      up = rotateCamera(up, 0, 0.05);
      assert.equal(distance(up.position, start.position), 0);
      assertCameraSafe(up, `${start.name}: pitch up ${step}`);
    }
    assert.equal(up.pitch, LOOK_PITCH_LIMIT);
    let down = up;
    for (let step = 0; step < 120; step++) {
      down = rotateCamera(down, 0, -0.05);
      assert.equal(distance(down.position, start.position), 0);
      assertCameraSafe(down, `${start.name}: pitch down ${step}`);
    }
    assert.equal(down.pitch, -LOOK_PITCH_LIMIT);

    const huge = rotateCamera(state, Math.PI * 2, 1000);
    assert.equal(huge.pitch, LOOK_PITCH_LIMIT);
    assert.ok(Math.abs(normalizeAngle(huge.yaw - state.yaw)) < 1e-9);
    assert.equal(rotateCamera(state, Number.NaN, 0.1), state);
    assert.equal(rotateCamera(state, 0.1, Number.POSITIVE_INFINITY), state);
    assert.equal(rotateCamera(state, 0, 0), state);
  }
});

test('Look dolly and strafe pass doorways, stop before head-on surfaces and glide along them', () => {
  const door = moveWithProof(lookState(p(0, 3.4, 13), 0, 0), 2, 4, 'entrance door');
  assert.ok(Math.abs(door.position.x) < 1e-9 && Math.abs(door.position.z - 5) < 1e-9);
  assert.equal(isPointBlocked(door.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE), false);

  const southArch = moveWithProof(lookState(p(0, 3.4, -5), 0, 0), 1.5, 4, 'south gallery arch');
  assert.ok(Math.abs(southArch.position.x) < 1e-9 && Math.abs(southArch.position.z + 11) < 1e-9);
  const northArch = moveWithProof(lookState(p(0, 3.4, -21), 0, 0), 1.5, 4, 'north salon arch');
  assert.ok(Math.abs(northArch.position.x) < 1e-9 && Math.abs(northArch.position.z + 27) < 1e-9);

  const eastPortal = moveWithProof(lookState(p(9, 3.4, 0), Math.PI / 2, 0), 1.5, 4, 'east wing portal');
  assert.ok(Math.abs(eastPortal.position.x - 15) < 1e-9 && Math.abs(eastPortal.position.z) < 1e-9);
  const westPortal = moveWithProof(lookState(p(-9, 3.4, 0), -Math.PI / 2, 0), 1.5, 4, 'west wing portal');
  assert.ok(Math.abs(westPortal.position.x + 15) < 1e-9 && Math.abs(westPortal.position.z) < 1e-9);

  const wall = moveWithProof(lookState(p(6, 3.4, 3.5), Math.PI / 2, 0), 2, 4, 'east wall');
  const eastLimit = GRAND_HALL_DIMS.maxX - CAMERA_CLEARANCE;
  assert.ok(
    wall.position.x > 11.0 && wall.position.x < eastLimit,
    `Dolly must stop before the east wall/frame, stopped at x=${wall.position.x}`
  );
  assert.ok(Math.abs(wall.position.x - 11.325) < 0.01, 'Documented east-wall/frame stop regressed');
  const wallAgain = moveCameraAlongView(wall, 2);
  assert.ok(distance(wallAgain.position, wall.position) < 1e-9, 'A head-on wall dolly must not creep through the wall');

  const strafed = strafeCamera(lookState(p(10.8, 3.4, 3.5), 0, 0), 5);
  assertCameraSafe(strafed, 'east wall strafe');
  assertChordSafe(lookState(p(10.8, 3.4, 3.5), 0, 0), strafed, 'east wall strafe');
  assert.ok(strafed.position.x > 11.0 && strafed.position.x < eastLimit);
  assert.ok(Math.abs(strafed.position.x - 11.325) < 0.01);
  assert.ok(distance(strafeCamera(strafed, 5).position, strafed.position) < 1e-9, 'Head-on strafe must not creep');

  const floorStart = lookState(p(0, 3.4, 0), 0, -LOOK_PITCH_LIMIT);
  const floor = moveWithProof(floorStart, 2, 4, 'floor');
  const minFloor = getCameraMinFloorY(floor.position.x, floor.position.z);
  assert.ok(floor.position.y >= minFloor - 1e-9, 'Lens dipped below the finished floor clearance');
  assert.ok(Math.abs(floor.position.y - 1.3648) < 0.01, `Unexpected floor stop y=${floor.position.y}`);
  const floorGlide = moveWithProof(floor, 2, 1, 'floor glide');
  assert.ok(distance(floorGlide.position, floor.position) > 0.25, 'Floor contact should glide horizontally, not stop dead');
  assert.ok(Math.abs(floorGlide.position.y - floor.position.y) < 0.01, 'Floor glide must stay at floor clearance');
  assert.ok(floorGlide.position.z < floor.position.z - 0.25, 'Floor glide must follow the horizontal view heading');

  const ceilingStart = lookState(p(0, 3.4, -16), 0, LOOK_PITCH_LIMIT);
  const ceiling = moveWithProof(ceilingStart, 2, 4, 'ceiling');
  assert.ok(
    ceiling.position.y > ELEVATIONS.galleryCeilingY - CAMERA_CLEARANCE - 0.2 &&
      ceiling.position.y < ELEVATIONS.galleryCeilingY,
    `Unexpected ceiling stop y=${ceiling.position.y}`
  );
  assert.ok(Math.abs(ceiling.position.y - 6.4651) < 0.01);
  const ceilingGlide = moveWithProof(ceiling, 2, 1, 'ceiling glide');
  assert.ok(distance(ceilingGlide.position, ceiling.position) > 0.25, 'Ceiling contact should glide horizontally, not stop dead');
  assert.ok(Math.abs(ceilingGlide.position.y - ceiling.position.y) < 0.01, 'Ceiling glide must stay at ceiling clearance');
  assert.ok(ceilingGlide.position.z < ceiling.position.z - 0.25, 'Ceiling glide must follow the horizontal view heading');

  const look = lookState(p(0, 3.4, 0), 0, 0);
  const orbit = setCameraControlMode(look, 'orbit');
  assert.equal(moveCameraAlongView(orbit, 1), orbit);
  assert.equal(strafeCamera(orbit, 1), orbit);
  assert.equal(zoomOrbitCamera(look, 0.8), look);
  assert.equal(moveCameraAlongView(look, Number.NaN), look);
  assert.equal(strafeCamera(look, Number.POSITIVE_INFINITY), look);
  assert.equal(zoomOrbitCamera(orbit, 0), orbit);
  assert.equal(zoomOrbitCamera(orbit, Number.NaN), orbit);
});

test('Look movement glides along obstacles and approaches surfaces closely, and Orbit zoom-in reaches the obstacle ahead', () => {
  assert.ok(CAMERA_NEAR_PLANE > 0 && CAMERA_NEAR_PLANE < CAMERA_CLEARANCE);
  assert.equal(CAMERA_CLEARANCE, 0.16);

  // Head-on wall stop approaches the inspection frame to lens clearance + sweep skin.
  const wallStart = lookState(p(6, 3.4, 3.5), Math.PI / 2, 0);
  const wall = moveWithProof(wallStart, 2, 4, 'close wall approach');
  const frameHit = segmentFirstHit(p(11.0, 3.4, 3.5), p(12.0, 3.4, 3.5), MUSEUM_CAMERA_BLOCKERS, 0);
  if (!frameHit) throw new Error('Expected the east wall inspection frame to be the first blocker');
  assert.ok(frameHit.blockerId.startsWith('frame:'), 'Expected the east wall inspection frame to be the first blocker');
  const frameFrontX = 11.0 + frameHit.t;
  const wallGap = frameFrontX - wall.position.x;
  assert.ok(wallGap >= CAMERA_CLEARANCE - 1e-6, `Lens entered the frame clearance: gap ${wallGap}`);
  assert.ok(wallGap < 0.25, `Lens should approach the frame more closely than the old 0.32 m margin, gap ${wallGap.toFixed(3)}m`);
  assert.ok(wallGap < CAMERA_CLEARANCE + 0.02);
  const wallBoundaryAhead = segmentFirstHit(
    wall.position,
    addScaled(wall.position, forwardFromAngles(Math.PI / 2, 0), 1),
    MUSEUM_CAMERA_BLOCKERS,
    CAMERA_CLEARANCE
  );
  assert.ok(wallBoundaryAhead && wallBoundaryAhead.t < 0.02, 'Lens should rest just before the clearance boundary');

  // Diagonal dolly and strafe into a wall slide tangentially instead of stopping dead.
  const slideStart = lookState(p(10.8, 3.4, 6.0), 0.5, 0);
  const slid = moveWithProof(slideStart, 1.5, 1, 'diagonal wall slide');
  assert.ok(slid.position.x > 11.28 && slid.position.x <= 11.34, `Diagonal dolly should reach the east wall stop, x=${slid.position.x}`);
  assert.ok(slid.position.z < 4.9, `Diagonal dolly should slide north along the wall, z=${slid.position.z}`);

  const strafeStart = lookState(p(10.8, 3.4, 3.5), 0.5, 0);
  const strafeSlid = strafeCamera(strafeStart, 1.5);
  assertCameraSafe(strafeSlid, 'diagonal wall strafe slide');
  assertChordSafe(strafeStart, strafeSlid, 'diagonal wall strafe slide');
  assert.ok(strafeSlid.position.x > 11.28 && strafeSlid.position.x <= 11.34, `Strafe should reach the east wall stop, x=${strafeSlid.position.x}`);
  assert.ok(strafeSlid.position.z > 4.1 && strafeSlid.position.z < 4.3, `Strafe should keep its tangential southward motion, z=${strafeSlid.position.z}`);
  assert.ok(distance(strafeSlid.position, strafeStart.position) > 0.85, 'Diagonal strafe must glide instead of stopping at the wall');

  // Orbit zoom-in walks the lens toward the obstacle in front instead of stopping 60% short.
  const orbitStart = setCameraControlMode(lookState(p(10.8, 3.4, 6.0), Math.PI / 2, 0), 'orbit');
  assert.ok(orbitStart.orbit);
  const pivotDistance = distance(orbitStart.position, orbitStart.orbit.pivot);
  assert.ok(Math.abs(pivotDistance - 0.525) < 0.02, `Pivot should sit near the wall ahead, distance=${pivotDistance}`);
  assert.ok(orbitStart.orbit.pivot.x > 11.3, 'Pivot should sit beside the obstacle instead of well short of it');
  let orbit = orbitStart;
  for (let step = 0; step < 30; step++) {
    const next = zoomOrbitCamera(orbit, 0.8);
    assertCameraSafe(next, `orbit approach ${step}`);
    assertChordSafe(orbit, next, `orbit approach ${step}`);
    orbit = next;
  }
  assert.ok(orbit.orbit);
  assert.ok(Math.abs(orbit.orbit.desiredRadius - ORBIT_ABSOLUTE_MIN_RADIUS) < 1e-9);
  assert.ok(orbit.position.x > 11.2, `Orbit zoom-in should move close to the obstacle ahead, x=${orbit.position.x}`);
  assert.ok(orbit.position.x < 11.33, `Orbit zoom-in must stay outside the clearance shell, x=${orbit.position.x}`);
  const orbitGap = frameFrontX - orbit.position.x;
  assert.ok(orbitGap >= CAMERA_CLEARANCE, `Orbit zoom-in entered lens clearance: gap ${orbitGap}`);
  assert.ok(
    orbitGap < CAMERA_CLEARANCE + ORBIT_ABSOLUTE_MIN_RADIUS + 0.02,
    `Orbit zoom-in stopped short of the obstacle: gap ${orbitGap.toFixed(3)}m`
  );
  assert.ok(orbitGap < 0.27, 'Orbit zoom-in should reach within about 0.25 m of the obstacle ahead');
  assertCameraSafe(zoomOrbitCamera(orbit, 0.8), 'orbit approach limit');

  // Repeated forward input from every preset glides past nearby columns/rails instead of dead-stopping.
  for (const preset of DEVELOPER_CAMERA_PRESETS) {
    let state = freeStateFromPose(preset, 'look');
    for (let step = 0; step < 24; step++) {
      state = moveCameraAlongView(state, 0.5);
      assertCameraSafe(state, `preset ${preset.id} forward ${step}`);
    }
    assert.ok(
      distance(state.position, preset.position) > 5,
      `Preset ${preset.id} forward movement dead-stopped after ${distance(state.position, preset.position).toFixed(2)}m`
    );
  }
});

test('safe look targets and nearby orbit pivots stay on the view ray and clear of solids', () => {
  const open = lookState(p(0, 3.4, 0), 0, 0);
  const openTarget = findSafeLookTarget(open.position, open.yaw, open.pitch);
  assert.deepEqual(openTarget, p(0, 3.4, -LOOK_TARGET_DISTANCE));
  assert.equal(isSafeCameraTarget(openTarget), true);
  assert.deepEqual(poseFromFreeState(open), { position: open.position, target: openTarget });

  const nearWall = lookState(p(10.8, 3.4, 6.0), Math.PI / 2, 0);
  const wallTarget = findSafeLookTarget(nearWall.position, nearWall.yaw, nearWall.pitch);
  const wallAimDistance = distance(nearWall.position, wallTarget);
  assert.equal(isSafeCameraTarget(wallTarget), true);
  assert.ok(wallAimDistance > 0.05 && wallAimDistance <= LOOK_TARGET_DISTANCE + 1e-9);
  assert.ok(wallTarget.x < GRAND_HALL_DIMS.maxX - 0.2, 'Look target must stop before the wall');
  const wallForward = forwardFromAngles(nearWall.yaw, nearWall.pitch);
  const wallAim = {
    x: wallTarget.x - nearWall.position.x,
    y: wallTarget.y - nearWall.position.y,
    z: wallTarget.z - nearWall.position.z,
  };
  const wallAimLength = Math.hypot(wallAim.x, wallAim.y, wallAim.z);
  assert.ok(
    (wallAim.x * wallForward.x + wallAim.y * wallForward.y + wallAim.z * wallForward.z) / wallAimLength > 1 - 1e-9,
    'Look target must stay on the exact view ray'
  );

  for (const [name, position, yaw, pitch, expectedMax] of [
    ['open hall', p(0, 3.4, 0), 0, 0, DEFAULT_ORBIT_RADIUS],
    ['facing wall', p(10.8, 3.4, 6.0), Math.PI / 2, 0, 0.53],
    ['floor', p(0, 1.53, -16), 0, -1.3, 0.18],
    ['ceiling', p(0, 6.29, -16), 0, 1.3, 0.19],
    ['bounds edge', p(33.8, 17.8, 46.8), Math.PI / 2, 0, 0.25],
  ] as const) {
    const state = setCameraControlMode(lookState(position, yaw, pitch), 'orbit');
    assertCameraSafe(state, `${name}: initial orbit`);
    assert.ok(state.orbit);
    const pivotDistance = distance(position, state.orbit.pivot);
    assert.ok(
      pivotDistance >= ORBIT_ABSOLUTE_MIN_RADIUS - 1e-9 && pivotDistance <= expectedMax + 1e-9,
      `${name}: pivot distance ${pivotDistance.toFixed(4)} outside expected (0.08..${expectedMax})`
    );
    assert.ok(Math.abs(state.orbit.desiredRadius - pivotDistance) < 1e-9);
    const forward = forwardFromAngles(yaw, pitch);
    const onRay = addScaled(position, forward, pivotDistance);
    assert.ok(distance(state.orbit.pivot, onRay) < 1e-9, `${name}: pivot must sit on the view ray`);
    assert.ok(isSafeCameraTarget(state.orbit.pivot));
    assert.deepEqual(poseFromFreeState(state).target, state.orbit.pivot);
  }
  assert.equal(distance(p(0, 3.4, 0), createOrbitState(p(0, 3.4, 0), 0, 0).pivot), DEFAULT_ORBIT_RADIUS);

  const directPivot = p(0, 3.4, -2.8);
  const resolved = resolveOrbitPosition(directPivot, 0, 0, 2.8);
  assert.ok(resolved && distance(resolved, p(0, 3.4, 0)) < 1e-9);
  assert.equal(resolveOrbitPosition(directPivot, 0, 0, 0.01), null);
  assert.equal(resolveOrbitPosition(directPivot, 0, 0, Number.NaN), null);
  const wallResolved = resolveOrbitPosition(p(10.8, 3.4, 3.2), 0, 0, ORBIT_MAX_RADIUS);
  assert.ok(wallResolved);
  assert.ok(wallResolved.z < 7.6 && isSafeCameraTarget(wallResolved));

  for (const preset of DEVELOPER_CAMERA_PRESETS) {
    const expected = anglesFromDirection({
      x: preset.target.x - preset.position.x,
      y: preset.target.y - preset.position.y,
      z: preset.target.z - preset.position.z,
    });
    for (const mode of ['look', 'orbit'] as const) {
      const state = freeStateFromPose(preset, mode);
      assert.deepEqual(state.position, preset.position);
      assert.equal(state.mode, mode);
      assert.ok(Math.abs(normalizeAngle(state.yaw - expected.yaw)) < 1e-9);
      assert.ok(Math.abs(state.pitch - clampLookPitch(expected.pitch)) < 1e-9);
      const pose = poseFromFreeState(state);
      assert.deepEqual(pose.position, preset.position);
      assert.ok(isSafeCameraTarget(pose.target));
      const aim = new Vector3(
        pose.target.x - pose.position.x,
        pose.target.y - pose.position.y,
        pose.target.z - pose.position.z
      ).normalize();
      const wanted = new Vector3(
        preset.target.x - preset.position.x,
        preset.target.y - preset.position.y,
        preset.target.z - preset.position.z
      ).normalize();
      assert.ok(aim.dot(wanted) > 1 - 1e-9, `Preset ${preset.id} ${mode} direction drifted`);
      if (mode === 'orbit') {
        assert.ok(state.orbit);
        assert.ok(Math.abs(distance(state.position, state.orbit.pivot) - state.orbit.desiredRadius) < 1e-9);
        assert.ok(isSafeCameraTarget(state.orbit.pivot));
      } else {
        assert.equal(state.orbit, null);
      }
    }
  }
  for (const mode of ['look', 'orbit'] as const) {
    const steep = freeStateFromPose({ position: p(0, 3.4, 0), target: p(0, 20, 0) }, mode);
    assert.equal(steep.pitch, LOOK_PITCH_LIMIT);
    assert.deepEqual(steep.position, p(0, 3.4, 0));
  }
});

test('Look/Orbit toggle preserves lens position and view direction at every pitch including the limits', () => {
  const pitches = [0, 0.6, -0.9, 1.2, LOOK_PITCH_LIMIT, -LOOK_PITCH_LIMIT];
  for (const yaw of [0, 0.3, Math.PI]) {
    for (const pitch of pitches) {
      const look = lookState(p(0, 3.4, 0), yaw, pitch);
      const orbit = setCameraControlMode(look, 'orbit');
      assert.equal(orbit.mode, 'orbit');
      assert.deepEqual(orbit.position, look.position);
      assert.equal(orbit.yaw, look.yaw);
      assert.equal(orbit.pitch, pitch, `Toggle at pitch ${pitch} must not clamp or snap pitch`);
      assert.equal(directionDelta(look, orbit), 0);
      assert.ok(orbit.orbit);
      assert.ok(isSafeCameraTarget(orbit.orbit.pivot));
      assert.ok(Math.abs(distance(orbit.position, orbit.orbit.pivot) - orbit.orbit.desiredRadius) < 1e-9);
      assertCameraSafe(orbit, `toggle look->orbit yaw=${yaw} pitch=${pitch}`);
      assert.equal(setCameraControlMode(orbit, 'orbit'), orbit);
      assert.equal(setCameraControlMode(look, 'look'), look);

      const yawed = rotateCamera(orbit, 0.05, 0);
      assert.ok(
        Math.abs(yawed.pitch - pitch) < 1e-12,
        `Yaw drag at pitch ${pitch} must not change pitch`
      );
      assertCameraSafe(yawed, `post-toggle yaw drag pitch=${pitch}`);
      if (pitch < LOOK_PITCH_LIMIT - 1e-9) {
        const pitched = rotateCamera(orbit, 0, -0.05);
        assert.ok(Math.abs(pitched.pitch - Math.max(-LOOK_PITCH_LIMIT, pitch - 0.05)) < 1e-9);
        assertCameraSafe(pitched, `post-toggle pitch drag pitch=${pitch}`);
      } else {
        assert.equal(rotateCamera(orbit, 0, 0.05).pitch, LOOK_PITCH_LIMIT);
        const inward = rotateCamera(orbit, 0, -0.05);
        assert.ok(Math.abs(inward.pitch - (LOOK_PITCH_LIMIT - 0.05)) < 1e-9);
        assertCameraSafe(inward, 'inward pitch from upper limit');
      }
      if (pitch <= -LOOK_PITCH_LIMIT + 1e-9) {
        assert.equal(rotateCamera(orbit, 0, -0.05).pitch, -LOOK_PITCH_LIMIT);
        const inward = rotateCamera(orbit, 0, 0.05);
        assert.ok(Math.abs(inward.pitch - (-LOOK_PITCH_LIMIT + 0.05)) < 1e-9);
        assertCameraSafe(inward, 'inward pitch from lower limit');
      }

      const back = setCameraControlMode(yawed, 'look');
      assert.equal(back.mode, 'look');
      assert.equal(back.orbit, null);
      assert.deepEqual(back.position, yawed.position);
      assert.equal(back.yaw, yawed.yaw);
      assert.equal(back.pitch, yawed.pitch);
      assert.equal(directionDelta(back, yawed), 0);
      assertCameraSafe(back, `toggle orbit->look yaw=${yaw} pitch=${pitch}`);
    }
  }
  const look = lookState(p(0, 3.4, 0), 0.2, 0.4);
  const missingOrbit: FreeCameraState = { ...look, mode: 'orbit', orbit: null };
  const repaired = setCameraControlMode(missingOrbit, 'orbit');
  assert.ok(repaired.orbit);
  assert.deepEqual(repaired.position, look.position);
  assert.equal(repaired.yaw, look.yaw);
  assert.equal(repaired.pitch, look.pitch);
  assert.equal(directionDelta(repaired, look), 0);
  assertCameraSafe(repaired, 'orbit state repair');
});
test('orbit pull-in and recovery stay smooth and never snap or jam against a wall', () => {
  const start = setCameraControlMode(lookState(p(10.8, 3.4, 6.0), 0, 0), 'orbit');
  assertCameraSafe(start, 'pull-in: start');
  assert.ok(start.orbit);
  assert.ok(Math.abs(distance(start.position, start.orbit.pivot) - DEFAULT_ORBIT_RADIUS) < 1e-9);

  let drag = start;
  for (let step = 0; step < 32; step++) {
    const next = rotateCamera(drag, -0.05, 0);
    assert.ok(Math.abs(normalizeAngle(next.yaw - drag.yaw) + 0.05) < 1e-9);
    assertIncrementalOrbitStep(drag, next, `pull-in drag ${step}`);
    drag = next;
  }
  const draggedRadius = distance(drag.position, drag.orbit!.pivot);
  assert.ok(draggedRadius >= ORBIT_ABSOLUTE_MIN_RADIUS && draggedRadius < 0.75);
  assert.ok(drag.orbit!.desiredRadius > draggedRadius + 0.5, 'Wall pull-in must not permanently shrink desiredRadius');
  assert.ok(Math.abs(drag.yaw + 1.6) < 1e-9);

  const pulled = rotateCamera(start, -Math.PI / 2, 0);
  assertCameraSafe(pulled, 'pulled single call');
  assert.ok(pulled.orbit);
  const pulledRadius = distance(pulled.position, pulled.orbit.pivot);
  assert.ok(Math.abs(pulled.yaw + Math.PI / 2) < 1e-9);
  assert.ok(pulledRadius >= ORBIT_ABSOLUTE_MIN_RADIUS && pulledRadius < 0.75);
  assert.ok(Math.abs(pulledRadius - 0.5262) < 0.02, `Unexpected pulled radius ${pulledRadius}`);
  assert.ok(
    pulled.orbit.desiredRadius > pulledRadius + 0.5,
    'Collision pull-in must keep the requested radius for recovery'
  );

  const zoomIn = zoomOrbitCamera(pulled, 0.8);
  assertCameraSafe(zoomIn, 'zoom after pull-in');
  assertChordSafe(pulled, zoomIn, 'zoom after pull-in');
  assert.ok(zoomIn !== pulled && zoomIn.orbit);
  assert.ok(Math.abs(zoomIn.orbit.desiredRadius - 0.42096) < 1e-3);
  assert.ok(distance(zoomIn.position, zoomIn.orbit.pivot) < pulledRadius);
  assert.ok(Math.abs(distance(zoomIn.position, zoomIn.orbit.pivot) - zoomIn.orbit.desiredRadius) < 1e-6);

  let state = pulled;
  let sawSmoothIntermediate = false;
  for (let step = 0; step < 64; step++) {
    const next = rotateCamera(state, 0.05, 0);
    const deltaYaw = normalizeAngle(next.yaw - state.yaw);
    assert.ok(Math.abs(deltaYaw - 0.05) < 1e-9, `Recovery step ${step} jammed`);
    assertIncrementalOrbitStep(state, next, `recovery step ${step}`);
    const moved = distance(state.position, next.position);
    assert.ok(moved <= 0.8, `Recovery step ${step} jumped ${moved.toFixed(3)}m`);
    const radius = distance(next.position, next.orbit!.pivot);
    if (radius > pulledRadius + 0.05 && radius < next.orbit!.desiredRadius - 0.25) {
      sawSmoothIntermediate = true;
    }
    if (step === 4) {
      assert.ok(radius < 0.7, `Recovery snapped outward to radius ${radius.toFixed(3)} in 5 steps`);
    }
    state = next;
  }
  assert.ok(sawSmoothIntermediate, 'Recovery must pass through intermediate radii instead of snapping');
  assertCameraSafe(state, 'recovery final');
  assert.ok(state.orbit);
  const recoveredRadius = distance(state.position, state.orbit.pivot);
  assert.ok(
    Math.abs(recoveredRadius - state.orbit.desiredRadius) < 1e-6,
    `Orbit should recover its desired radius, got ${recoveredRadius.toFixed(3)} of ${state.orbit.desiredRadius.toFixed(3)}`
  );
  assert.ok(state.orbit.desiredRadius > DEFAULT_ORBIT_RADIUS - 1e-6);
});

test('orbit full-circle drags near walls, floor, ceiling and world bounds remain safe and smooth', () => {
  const starts = [
    { name: 'south wall', position: p(0, 3.4, 7.6), yaw: Math.PI, pitch: 0, expectReanchor: false },
    { name: 'near corner', position: p(11.15, 3.4, 7.1), yaw: Math.PI / 2, pitch: 0, expectReanchor: true },
    { name: 'gallery floor', position: p(0, 1.53, -16), yaw: 0, pitch: -1.3, expectReanchor: false },
    { name: 'gallery ceiling', position: p(0, 6.29, -16), yaw: 0, pitch: 1.3, expectReanchor: false },
    { name: 'world bounds corner', position: p(33.8, 17.8, 46.8), yaw: 0, pitch: 0, expectReanchor: false },
    { name: 'near east wall', position: p(10.8, 3.4, 6.0), yaw: 0, pitch: 0, expectReanchor: false },
  ];
  for (const start of starts) {
    let state = setCameraControlMode(lookState(start.position, start.yaw, start.pitch), 'orbit');
    assertCameraSafe(state, `${start.name}: start`);
    let yawTravel = 0;
    let reanchors = 0;
    for (let step = 0; step < 126; step++) {
      const next = rotateCamera(state, 0.05, 0);
      const deltaYaw = normalizeAngle(next.yaw - state.yaw);
      assert.ok(
        Math.abs(deltaYaw - 0.05) < 1e-9,
        `${start.name}: step ${step} jammed (yaw delta ${deltaYaw})`
      );
      assertIncrementalOrbitStep(state, next, `${start.name}: step ${step}`);
      const moved = distance(state.position, next.position);
      assert.ok(moved <= 0.8, `${start.name}: step ${step} jumped ${moved.toFixed(3)}m`);
      if (distance(state.orbit!.pivot, next.orbit!.pivot) > 1e-9) reanchors++;
      yawTravel += deltaYaw;
      state = next;
    }
    assert.ok(Math.abs(yawTravel - 126 * 0.05) < 1e-9, `${start.name}: full-circle yaw travel ${yawTravel}`);
    assertCameraSafe(state, `${start.name}: final`);
    if (start.expectReanchor) {
      assert.ok(reanchors > 0, `${start.name}: corner orbit should exercise in-place re-anchoring`);
    }

    const initial = setCameraControlMode(lookState(start.position, start.yaw, start.pitch), 'orbit');
    const fullTurn = rotateCamera(initial, Math.PI * 2, 0);
    assertCameraSafe(fullTurn, `${start.name}: single full turn`);
    assert.ok(Math.abs(normalizeAngle(fullTurn.yaw - start.yaw)) < 1e-9);
    assert.ok(isWithinCameraPositionBounds(fullTurn.position));
  }

  for (const [name, position, yaw] of [
    ['corner', p(11.15, 3.4, 7.1), Math.PI / 2],
    ['open hall', p(0, 3.4, 0), 0],
  ] as const) {
    let state = setCameraControlMode(lookState(position, yaw, 0), 'orbit');
    let minPitch = 0;
    let maxPitch = 0;
    for (const [deltaPitch, steps] of [
      [0.04, 45],
      [-0.04, 90],
      [0.04, 45],
    ] as const) {
      for (let step = 0; step < steps; step++) {
        const next = rotateCamera(state, 0, deltaPitch);
        assertIncrementalOrbitStep(state, next, `${name}: pitch sweep ${step}`);
        minPitch = Math.min(minPitch, next.pitch);
        maxPitch = Math.max(maxPitch, next.pitch);
        state = next;
      }
    }
    assert.ok(minPitch <= -LOOK_PITCH_LIMIT + 1e-9, `${name}: orbit pitch never reached lower limit`);
    assert.ok(maxPitch >= LOOK_PITCH_LIMIT - 1e-9, `${name}: orbit pitch never reached upper limit`);
    assert.ok(Math.abs(state.pitch - 0.4) < 1e-9, `${name}: pitch sweep settled at ${state.pitch}`);
    assertCameraSafe(state, `${name}: pitch sweep final`);
  }
});

test('orbit zoom spans the full radius range and respects walls', () => {
  const start = setCameraControlMode(lookState(p(0, 3.4, 0), 0, 0), 'orbit');
  assertCameraSafe(start, 'zoom: start');
  assert.ok(start.orbit);
  assert.ok(Math.abs(distance(start.position, start.orbit.pivot) - DEFAULT_ORBIT_RADIUS) < 1e-9);

  let state = start;
  for (let step = 0; step < 40; step++) {
    const next = zoomOrbitCamera(state, 0.8);
    assertCameraSafe(next, `zoom in ${step}`);
    assertChordSafe(state, next, `zoom in ${step}`);
    state = next;
  }
  assert.ok(Math.abs(state.orbit!.desiredRadius - ORBIT_ABSOLUTE_MIN_RADIUS) < 1e-12);
  assert.ok(Math.abs(distance(state.position, state.orbit!.pivot) - ORBIT_ABSOLUTE_MIN_RADIUS) < 1e-6);
  assert.ok(Math.abs(state.position.z + 2.72) < 1e-6);
  assert.equal(zoomOrbitCamera(state, 0.8), state);
  assert.equal(zoomOrbitCamera(state, 0), state);
  assert.equal(zoomOrbitCamera(state, -1), state);
  assert.equal(zoomOrbitCamera(state, Number.NaN), state);

  let out = state;
  for (let step = 0; step < 20; step++) {
    const next = zoomOrbitCamera(out, 1.5);
    assertCameraSafe(next, `zoom out ${step}`);
    assertChordSafe(out, next, `zoom out ${step}`);
    out = next;
  }
  assert.ok(Math.abs(out.orbit!.desiredRadius - ORBIT_MAX_RADIUS) < 1e-12);
  assert.ok(Math.abs(distance(out.position, out.orbit!.pivot) - ORBIT_MAX_RADIUS) < 1e-6);
  assert.ok(Math.abs(out.position.z - 4.7) < 1e-6);
  assert.equal(zoomOrbitCamera(out, 1.5), out);

  let back = out;
  for (let step = 0; step < 10; step++) {
    const next = zoomOrbitCamera(back, 0.8);
    assertCameraSafe(next, `zoom back ${step}`);
    assertChordSafe(back, next, `zoom back ${step}`);
    back = next;
  }
  assert.ok(back.orbit!.desiredRadius > ORBIT_ABSOLUTE_MIN_RADIUS && back.orbit!.desiredRadius < 1);
  assert.ok(Math.abs(distance(back.position, back.orbit!.pivot) - back.orbit!.desiredRadius) < 1e-6);

  let wall = setCameraControlMode(lookState(p(10.8, 3.4, 6.0), 0, 0), 'orbit');
  for (let step = 0; step < 8; step++) {
    const next = zoomOrbitCamera(wall, 1.5);
    assertCameraSafe(next, `wall zoom out ${step}`);
    assertChordSafe(wall, next, `wall zoom out ${step}`);
    wall = next;
  }
  assert.ok(Math.abs(wall.orbit!.desiredRadius - ORBIT_MAX_RADIUS) < 1e-9);
  const wallRadius = distance(wall.position, wall.orbit!.pivot);
  assert.ok(wallRadius > 3.5 && wallRadius < wall.orbit!.desiredRadius - 1);
  assert.ok(Math.abs(wallRadius - 4.285) < 0.03, `Wall-limited orbit radius was ${wallRadius}`);
  assert.ok(wall.position.z > 7.45 && wall.position.z < 7.5);
});
type Landmark = readonly [number, number, number];
interface ProjectedMark {
  inside: boolean;
  x: number;
  y: number;
}

function projectMarks(
  preset: CameraPreset,
  aspect: number,
  marks: Record<string, Landmark>
): Map<string, ProjectedMark> {
  const camera = new PerspectiveCamera(effectivePresetFov(preset.fov, aspect), aspect, CAMERA_NEAR_PLANE, 260);
  camera.position.set(preset.position.x, preset.position.y, preset.position.z);
  camera.lookAt(preset.target.x, preset.target.y, preset.target.z);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const forward = camera.getWorldDirection(new Vector3());
  const projected = new Map<string, ProjectedMark>();
  for (const [name, coords] of Object.entries(marks)) {
    const point = new Vector3(coords[0], coords[1], coords[2]);
    const front = point.clone().sub(camera.position).dot(forward) > 0;
    const ndc = point.project(camera);
    projected.set(name, {
      inside: front && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1,
      x: ndc.x,
      y: ndc.y,
    });
  }
  return projected;
}

function insideCount(projected: Map<string, ProjectedMark>): number {
  return [...projected.values()].filter((mark) => mark.inside).length;
}

function assertInside(projected: Map<string, ProjectedMark>, names: readonly string[], label: string): void {
  for (const name of names) {
    const mark = projected.get(name);
    assert.ok(mark, `${label}: missing landmark ${name}`);
    assert.equal(mark.inside, true, `${label}: landmark ${name} left the frame at (${mark.x.toFixed(2)}, ${mark.y.toFixed(2)})`);
  }
}

function assertSafeRoute(from: TransitionWaypoint, preset: CameraPreset, label: string): void {
  assert.equal(
    isPointBlocked(from.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE),
    false,
    `${label}: route start is blocked`
  );
  assert.equal(isWithinCameraPositionBounds(from.position), true, `${label}: route start is out of bounds`);
  assert.ok(isSafeCameraTarget(from.target), `${label}: route start target is unsafe`);
  const path = buildSafeTransitionPath(from.position, from.target, preset.position, preset.target);
  assert.ok(path?.length, `${label}: no route to ${preset.id}`);
  let previous = from.position;
  for (const [index, waypoint] of path.entries()) {
    assert.equal(
      segmentFirstHit(previous, waypoint.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE),
      null,
      `${label}: segment ${index} to ${preset.id} clipped a blocker`
    );
    assert.ok(isSafeCameraTarget(waypoint.target), `${label}: waypoint ${index} target is unsafe`);
    previous = waypoint.position;
  }
  const last = path.at(-1)!;
  assert.deepEqual(last.position, preset.position);
  assert.deepEqual(last.target, preset.target);
}

test('presets are collision-safe and frame their key landmarks across landscape and portrait aspects', () => {
  assert.deepEqual(
    DEVELOPER_CAMERA_PRESETS.map((preset) => preset.id),
    ['exterior', 'grand-hall', 'first-gallery', 'internal-staircase']
  );
  for (const preset of DEVELOPER_CAMERA_PRESETS) {
    assert.ok(preset.label.length > 0);
    assert.equal(
      isPointBlocked(preset.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE),
      false,
      `Preset ${preset.id} lens is inside a blocker`
    );
    assert.equal(isWithinCameraPositionBounds(preset.position), true, `Preset ${preset.id} lens out of bounds`);
    const constrained = constrainCameraPosition(preset.position, preset.position);
    assert.ok(constrained && distance(constrained, preset.position) < 1e-6, `Preset ${preset.id} needs collision correction`);
    assert.ok(isSafeCameraTarget(preset.target), `Preset ${preset.id} target is unsafe`);
    assert.ok(distance(preset.position, preset.target) > 3, `Preset ${preset.id} lens-target distance too short`);
    assert.ok(preset.fov > 0 && preset.fov <= 72);
    for (const mode of ['look', 'orbit'] as const) {
      assertCameraSafe(freeStateFromPose(preset, mode), `Preset ${preset.id} ${mode}`);
    }
  }

  const exteriorMarks: Record<string, Landmark> = {
    facadeTL: [-26, 12.8, 8], facadeTR: [26, 12.8, 8], facadeBL: [-26, 1.2, 8], facadeBR: [26, 1.2, 8],
    pediment: [0, 14.3, 9.75], lantern: [0, 16.2, 0], doorTop: [0, 6.4, 8], doorBase: [0, 1.2, 8],
    stairsBase: [0, 0, 15.08], stairsL: [-5.3, 0, 15.08], stairsR: [5.3, 0, 15.08],
    colL: [-6.25, 10, 10.75], colR: [6.25, 10, 10.75],
  };
  const grandHallMarks: Record<string, Landmark> = {
    chandelier: [0, 8.6, 0], lantern: [0, 12.6, 0], northArchTop: [0, 6.6, -8], northArchBase: [0, 1.2, -8],
    southDoorTop: [0, 6.1, 8], southDoorBase: [0, 1.2, 8], westPortalL: [-12, 1.2, 2.4], westPortalR: [-12, 1.2, -2.4],
    westPortalTop: [-12, 6, 0], eastPortalTop: [12, 6, 0], columnNW: [-9.6, 4, 5.6], columnSW: [-9.6, 4, -5.6],
    mezzWfront: [-9.8, 6.8, 0], mezzWrail: [-9.5, 7.3, 0], floorCenter: [0, 1.2, 0], floorSouthEast: [8, 1.2, 5],
    scaleMarker: [2.65, 2.05, 2.2], mezzEfront: [9.8, 6.8, 0], columnNE: [9.6, 4, -5.6],
  };
  const galleryMarks: Record<string, Landmark> = {
    northArchTop: [0, 6, -24], northArchBase: [0, 1.2, -24], NWcornerTop: [-11.8, 6.2, -23.6],
    NEcornerTop: [11.8, 6.2, -23.6], NWframe: [-11.5, 3.25, -19], Nframe: [0, 3.25, -23.6],
    Wframe: [-11.5, 3.25, -15], Wframe2: [-11.5, 3.25, -12.5], Eframe: [11.5, 3.25, -19],
    floorCenter: [0, 1.2, -16], floorNear: [0, 1.2, -13], SarchTop: [0, 6.8, -8], SarchBase: [0, 1.2, -8],
  };
  const staircaseMarks: Record<string, Landmark> = {
    lowerStart: [0, 1.2, -26.4], lowerMid: [0, 2.6, -29.1], lowerTop: [0, 4, -31.84], midLanding: [0, 4, -34.5],
    midW: [-6.8, 4, -34.2], midE: [6.8, 4, -34.2], uwTop: [-5.65, 6.8, -26.72], ueTop: [5.65, 6.8, -26.72],
    uwBase: [-5.65, 4, -31.84], ueBase: [5.65, 4, -31.84], wLanding: [-8.5, 6.8, -25.5],
    eLanding: [8.5, 6.8, -25.5], backTop: [0, 12.2, -37.6], salonArchTop: [0, 10.2, -24],
    chandelier: [0, 8.6, -31.5], midBack: [0, 4, -37],
  };
  const preset = (id: CameraPreset['id']): CameraPreset => DEVELOPER_CAMERA_PRESETS.find((entry) => entry.id === id)!;

  const exterior = preset('exterior');
  for (const aspect of [16 / 9, 1.6, 4 / 3]) {
    const projected = projectMarks(exterior, aspect, exteriorMarks);
    assert.equal(insideCount(projected), 13, `Exterior landscape ${aspect}: expected all 13 landmarks in frame`);
  }
  for (const [aspect, minimum] of [[9 / 16, 9], [9 / 19.5, 8]] as const) {
    const projected = projectMarks(exterior, aspect, exteriorMarks);
    assert.ok(insideCount(projected) >= minimum, `Exterior portrait ${aspect}: too few landmarks in frame`);
    assertInside(projected, ['pediment', 'lantern', 'doorTop', 'doorBase', 'stairsBase'], `Exterior portrait ${aspect}`);
  }

  const grandHall = preset('grand-hall');
  for (const [aspect, minimum] of [[16 / 9, 17], [1.6, 16], [4 / 3, 13], [9 / 16, 12], [9 / 19.5, 11]] as const) {
    const projected = projectMarks(grandHall, aspect, grandHallMarks);
    assert.ok(
      insideCount(projected) >= minimum,
      `Grand Hall ${aspect}: expected at least ${minimum} of 19 landmarks, got ${insideCount(projected)}`
    );
  }
  assertInside(
    projectMarks(grandHall, 16 / 9, grandHallMarks),
    ['chandelier', 'lantern', 'northArchTop', 'northArchBase', 'westPortalR', 'columnSW', 'mezzWfront', 'mezzWrail', 'floorCenter', 'scaleMarker'],
    'Grand Hall 16:9'
  );
  assertInside(
    projectMarks(grandHall, 9 / 19.5, grandHallMarks),
    ['chandelier', 'northArchTop', 'northArchBase', 'westPortalR', 'columnSW', 'mezzWfront', 'mezzWrail', 'floorCenter', 'scaleMarker'],
    'Grand Hall 9:19.5'
  );

  const gallery = preset('first-gallery');
  for (const aspect of [16 / 9, 1.6, 4 / 3]) {
    const projected = projectMarks(gallery, aspect, galleryMarks);
    assert.ok(insideCount(projected) >= 9, `First Gallery landscape ${aspect}: expected at least 9 of 13 landmarks`);
    assertInside(
      projected,
      ['northArchTop', 'northArchBase', 'NWframe', 'Nframe', 'Wframe', 'Wframe2', 'floorCenter'],
      `First Gallery landscape ${aspect}`
    );
  }
  for (const [aspect, minimum, minX, maxX] of [
    [9 / 16, 6, 0.6, 0.78],
    [9 / 19.5, 5, 0.72, 0.9],
  ] as const) {
    const projected = projectMarks(gallery, aspect, galleryMarks);
    assert.ok(insideCount(projected) >= minimum, `First Gallery portrait ${aspect}: expected at least ${minimum} landmarks`);
    assertInside(projected, ['northArchTop', 'northArchBase', 'Nframe', 'floorCenter'], `First Gallery portrait ${aspect}`);
    const top = projected.get('northArchTop')!;
    const base = projected.get('northArchBase')!;
    assert.ok(top.x > minX && top.x < maxX, `First Gallery portrait ${aspect}: north arch x=${top.x.toFixed(2)}`);
    assert.ok(base.x > minX && base.x < maxX, `First Gallery portrait ${aspect}: north arch base x=${base.x.toFixed(2)}`);
    assert.ok(top.y > base.y, 'North arch top must sit above its base in the frame');
  }

  const staircase = preset('internal-staircase');
  for (const aspect of [16 / 9, 1.6, 4 / 3]) {
    const projected = projectMarks(staircase, aspect, staircaseMarks);
    assert.equal(insideCount(projected), 16, `Internal Staircase landscape ${aspect}: expected all 16 landmarks in frame`);
  }
  for (const [aspect, minimum] of [[9 / 16, 11], [9 / 19.5, 10]] as const) {
    const projected = projectMarks(staircase, aspect, staircaseMarks);
    assert.ok(insideCount(projected) >= minimum, `Internal Staircase portrait ${aspect}: expected at least ${minimum} landmarks`);
    assertInside(
      projected,
      ['lowerStart', 'lowerTop', 'midLanding', 'ueTop', 'ueBase', 'chandelier'],
      `Internal Staircase portrait ${aspect}`
    );
  }
});

test('manual, orbit and portico corridor poses route to every preset', () => {
  const manualOrigins: readonly [string, Vec3Tuple][] = [
    ['grand hall', p(0, 3.4, 0)],
    ['first gallery', p(0, 3.4, -16)],
    ['north salon upper', p(0, 8.2, -31)],
    ['stair mid landing', p(0, 4.8, -34)],
    ['stair upper landing', p(-8, 8.25, -25)],
    ['west wing', p(-19, 3.4, 0)],
    ['east wing', p(19, 3.4, 0)],
    ['portico', p(0, 3.4, 10)],
    ['forecourt', p(0, 2, 20)],
  ];
  assert.equal(manualOrigins.length, 9);
  for (const [name, position] of manualOrigins) {
    assert.equal(isPointBlocked(position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE), false, `${name} origin blocked`);
    for (const mode of ['look', 'orbit'] as const) {
      const state = setCameraControlMode(lookState(position, 0.4, -0.35), mode);
      assertCameraSafe(state, `${name} ${mode}`);
      const from = poseForRoute(state);
      for (const destination of DEVELOPER_CAMERA_PRESETS) {
        assertSafeRoute(from, destination, `${name} ${mode}`);
      }
    }
  }

  const porticoPoses = [
    {
      name: 'portico #13',
      position: p(-6.275544692532334, 6.902057641074922, 8.986076283721756),
      target: p(-6.155141847064224, 6.4180888805156755, 10.124420241417331),
    },
    {
      name: 'portico #17',
      position: p(1.6604930965831626, 8.342983409111842, 8.82348272104237),
      target: p(1.7270253374838376, 7.792245272804996, 10.124400705963774),
    },
    {
      name: 'portico #31',
      position: p(-6.097398018861124, 9.261339386066815, 9.866005372364569),
      target: p(-5.011203161542619, 8.494573237132103, 8.413687949995644),
    },
  ] as const;
  for (const entry of porticoPoses) {
    const angles = anglesFromDirection({
      x: entry.target.x - entry.position.x,
      y: entry.target.y - entry.position.y,
      z: entry.target.z - entry.position.z,
    });
    assert.equal(isPointBlocked(entry.position, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE), false, `${entry.name} blocked`);
    for (const mode of ['look', 'orbit'] as const) {
      const state = setCameraControlMode(lookState(entry.position, angles.yaw, angles.pitch), mode);
      assertCameraSafe(state, `${entry.name} ${mode}`);
      const from = poseForRoute(state);
      for (const destination of DEVELOPER_CAMERA_PRESETS) {
        assertSafeRoute(from, destination, `${entry.name} ${mode}`);
      }
    }
  }
  const squeezed = p(3.0902338035668335, 3.8516322625617887, 10.358337222124756);
  assert.equal(isPointBlocked(squeezed, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE), false, 'squeezed portico pose blocked');
  for (const mode of ['look', 'orbit'] as const) {
    const state = setCameraControlMode(lookState(squeezed, 0.5379311400167617, 1.15), mode);
    assertCameraSafe(state, `squeezed portico pose ${mode}`);
    const from = poseForRoute(state);
    for (const destination of DEVELOPER_CAMERA_PRESETS) {
      assertSafeRoute(from, destination, `squeezed portico pose ${mode}`);
    }
  }

  // Every hub in the portico back corridor (x gaps behind the front columns) must
  // remain clear for both the lens and the target so manual poses behind columns connect.
  const corridorZ = 8.0 + 1.2;
  for (const y of [3.4, 6.5, 9.0]) {
    for (const x of [-6, -5.2, -3.15, 0, 3.15, 5.2, 6]) {
      const hub = p(x, y, corridorZ);
      assert.equal(
        isPointBlocked(hub, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE),
        false,
        `Portico corridor hub (${x}, ${y}, ${corridorZ}) is blocked for the lens`
      );
      assert.equal(isSafeCameraTarget(hub), true, `Portico corridor hub (${x}, ${y}, ${corridorZ}) is an unsafe target`);
    }
  }
  for (const gap of [p(0, 3.4, corridorZ), p(3.15, 3.4, corridorZ), p(-5.2, 6.5, corridorZ)]) {
    for (const mode of ['look', 'orbit'] as const) {
      const state = setCameraControlMode(lookState(gap, 0, 0), mode);
      assertCameraSafe(state, `portico corridor gap ${mode}`);
      const from = poseForRoute(state);
      for (const destination of DEVELOPER_CAMERA_PRESETS) {
        assertSafeRoute(from, destination, `portico corridor gap (${gap.x}, ${gap.y}) ${mode}`);
      }
    }
  }
});

function poseForRoute(state: FreeCameraState): TransitionWaypoint {
  return poseFromFreeState(state);
}

test('seeded fuzz-style inspection sessions preserve camera safety invariants', () => {
  let seed = 1234567;
  const rnd = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(rnd() * items.length)]!;
  const areas = [
    { name: 'grand-hall', minX: -10.8, maxX: 10.8, minZ: -7, maxZ: 7, minY: 2.0, maxY: 9.5 },
    { name: 'first-gallery', minX: -10.8, maxX: 10.8, minZ: -23, maxZ: -8.9, minY: 2.0, maxY: 6.0 },
    { name: 'north-salon-low', minX: -10.8, maxX: 10.8, minZ: -36.8, maxZ: -24.8, minY: 2.0, maxY: 9.0 },
    { name: 'north-salon-upper', minX: -10.5, maxX: 10.5, minZ: -37, maxZ: -24.5, minY: 7.5, maxY: 10.5 },
    { name: 'west-wing', minX: -25.2, maxX: -13, minZ: -7, maxZ: 7, minY: 2.0, maxY: 6.0 },
    { name: 'east-wing', minX: 13, maxX: 25.2, minZ: -7, maxZ: 7, minY: 2.0, maxY: 6.0 },
    { name: 'portico', minX: -6, maxX: 6, minZ: 8.8, maxZ: 11.0, minY: 2.5, maxY: 9.5 },
    { name: 'forecourt', minX: -28, maxX: 28, minZ: 16, maxZ: 46, minY: 0.6, maxY: 14 },
  ];
  const makeSafeStart = (mode: CameraControlMode): FreeCameraState | null => {
    for (let attempt = 0; attempt < 200; attempt++) {
      const area = pick(areas);
      const position = p(
        area.minX + rnd() * (area.maxX - area.minX),
        area.minY + rnd() * (area.maxY - area.minY),
        area.minZ + rnd() * (area.maxZ - area.minZ)
      );
      const safe = constrainCameraPosition(position, position);
      if (!safe || distance(safe, position) > 1e-6) continue;
      if (!isWithinCameraPositionBounds(safe) || isPointBlocked(safe, MUSEUM_CAMERA_BLOCKERS, CAMERA_CLEARANCE)) continue;
      const yaw = (rnd() * 2 - 1) * Math.PI;
      const rawPitch = (rnd() * 2 - 1) * LOOK_PITCH_LIMIT;
      const pitch = mode === 'look' ? rawPitch : Math.max(-1.1, Math.min(0.5, rawPitch));
      const state = setCameraControlMode(lookState(safe, yaw, pitch), mode);
      if (!isSafeCameraTarget(poseFromFreeState(state).target)) continue;
      return state;
    }
    return null;
  };

  const starts: FreeCameraState[] = [];
  for (const mode of ['look', 'orbit'] as const) {
    for (let i = 0; i < 4; i++) {
      const start = makeSafeStart(mode);
      assert.ok(start, `Unable to generate a safe ${mode} fuzz start`);
      starts.push(start);
    }
  }
  let steps = 0;
  const routePresets = DEVELOPER_CAMERA_PRESETS.filter(
    (preset) => preset.id === 'exterior' || preset.id === 'internal-staircase'
  );
  for (const [index, start] of starts.entries()) {
    let state = start;
    assertCameraSafe(state, `fuzz#${index} start`);
    for (let step = 0; step < 90; step++) {
      const next = rotateCamera(state, 0.05, 0);
      const deltaYaw = normalizeAngle(next.yaw - state.yaw);
      assert.ok(Math.abs(deltaYaw - 0.05) < 1e-9, `fuzz#${index} yaw ${step} jammed`);
      assertIncrementalOrbitStep(state, next, `fuzz#${index} yaw ${step}`);
      const moved = distance(state.position, next.position);
      assert.ok(moved <= 0.8, `fuzz#${index} yaw ${step} jumped ${moved.toFixed(3)}m`);
      state = next;
      steps++;
    }
    for (const [deltaPitch, count] of [
      [0.04, 20],
      [-0.04, 40],
      [0.04, 20],
    ] as const) {
      for (let step = 0; step < count; step++) {
        const next = rotateCamera(state, 0, deltaPitch);
        assert.ok(Math.abs(next.pitch) <= LOOK_PITCH_LIMIT + 1e-9, `fuzz#${index} pitch escaped limits`);
        assertIncrementalOrbitStep(state, next, `fuzz#${index} pitch ${step}`);
        state = next;
        steps++;
      }
    }
    for (let step = 0; step < 15; step++) {
      const next = rotateCamera(state, 0.035, 0.025);
      assertIncrementalOrbitStep(state, next, `fuzz#${index} diagonal ${step}`);
      state = next;
      steps++;
    }
    if (state.mode === 'orbit') {
      for (const factor of [0.85, 0.85, 0.85, 1.15, 1.15, 1.3, 1.3, 0.6, 1.5]) {
        const next = zoomOrbitCamera(state, factor);
        assertCameraSafe(next, `fuzz#${index} zoom`);
        assertChordSafe(state, next, `fuzz#${index} zoom`);
        state = next;
        steps++;
      }
    } else {
      for (const travel of [0.6, 0.9, 0.7, -1.2, 0.5, -0.8]) {
        const next = moveCameraAlongView(state, travel);
        assertCameraSafe(next, `fuzz#${index} move`);
        assertChordSafe(state, next, `fuzz#${index} move`);
        state = next;
        steps++;
      }
      for (const travel of [0.5, -0.8, 0.6, -0.4]) {
        const next = strafeCamera(state, travel);
        assertCameraSafe(next, `fuzz#${index} strafe`);
        assertChordSafe(state, next, `fuzz#${index} strafe`);
        state = next;
        steps++;
      }
    }
    for (const mode of ['orbit', 'look'] as const) {
      const before = state;
      const next = setCameraControlMode(state, mode);
      assertCameraSafe(next, `fuzz#${index} toggle ${mode}`);
      assert.equal(next.mode, mode);
      assert.deepEqual(next.position, before.position);
      assert.equal(directionDelta(before, next), 0);
      state = next;
      steps++;
    }
    for (const mode of ['look', 'orbit'] as const) {
      const fromState = setCameraControlMode(state, mode);
      assertCameraSafe(fromState, `fuzz#${index} route start ${mode}`);
      const from = poseForRoute(fromState);
      for (const destination of routePresets) {
        assertSafeRoute(from, destination, `fuzz#${index} ${mode}`);
      }
    }
  }
  assert.equal(starts.length, 8);
  assert.ok(steps > 1500, `Expected a substantial fuzz session, ran ${steps} steps`);
});
