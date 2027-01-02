import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  buildSafeTransitionPath,
  CAMERA_TARGET_BOUNDS,
  CAMERA_CLEARANCE,
  clampCameraTarget,
  constrainCameraPosition,
  distance,
  getCameraMinFloorY,
  isSafeCameraTarget,
  isPointBlocked,
  MUSEUM_CAMERA_BLOCKERS,
  segmentFirstHit,
} from '../camera/cameraCollision';
import { advanceWaypoint } from '../camera/CameraRig';
import { freeStateFromPose, poseFromFreeState } from '../camera/cameraControls';
import { classifyRenderer, observeWebGlContext, readRendererDetails } from '../rendererDiagnostics';
import { ENTRANCE_CHEEK_CAPS, ENTRANCE_CHEEKS, ENTRANCE_THRESHOLD, INSPECTION_PORTALS, INSPECTION_STAIRS, entranceDoorLeaf, portalPieces } from './inspectionGeometry';
import { GROUND_FLOOR_SLOT_LAYOUT } from './groundFloorLayout';
import { DEVELOPER_CAMERA_PRESETS, type Vec3Tuple } from './museumCoordinates';
import { ELEVATIONS, EXTERIOR_DIMS, FRAME_DIMS, STAIRCASE_DIMS, WALL_THICKNESS } from './museumDimensions';
import {
  ALL_FINISHED_FLOOR_SURFACES,
  findCoplanarFloorOverlaps,
  findWallOverlaps,
  FINISHED_FLOOR_SLABS,
  FLOOR_RUNNER_SPEC,
  FOUNDATION_PODIUM_SLABS,
  STAIR_LANDING_SLABS,
  WALL_SEGMENTS,
} from './museumStructure';
import {
  buildExteriorStairProfile,
  buildExteriorStairTreads,
  buildLowerStairProfile,
  buildLowerStairTreads,
  buildUpperStairProfile,
  buildUpperStairTreads,
  createExtrudedStairGeometry,
  verifyStairTreadContinuity,
  upperStairSoffitY,
} from './stairGeometry';

test('floor slabs separate structural foundations from finished marble planes with zero coplanar overlap', () => {
  for (const foundation of FOUNDATION_PODIUM_SLABS) {
    assert.ok(
      foundation.maxY < ELEVATIONS.groundFloorY - 0.1,
      `Foundation ${foundation.id} (${foundation.maxY}) must stay strictly below finished floor (${ELEVATIONS.groundFloorY})`
    );
  }

  for (const floor of FINISHED_FLOOR_SLABS) {
    assert.equal(
      floor.maxY,
      ELEVATIONS.groundFloorY,
      `Finished floor ${floor.id} must terminate precisely at y=${ELEVATIONS.groundFloorY}`
    );
  }

  assert.deepEqual(
    findCoplanarFloorOverlaps(ALL_FINISHED_FLOOR_SURFACES),
    [],
    'Finished floors, exterior grounds, and stair landings must never have coplanar horizontal overlaps'
  );

  const mainSlab = FINISHED_FLOOR_SLABS.find((s) => s.id === 'finished-main-floor')!;
  const northSlab = FINISHED_FLOOR_SLABS.find((s) => s.id === 'finished-north-core-floor')!;
  const porticoSlab = FINISHED_FLOOR_SLABS.find((s) => s.id === 'finished-portico-terrace')!;

  assert.ok(Math.abs(northSlab.maxZ - mainSlab.minZ) < 1e-6, 'North core slab must meet main slab flush at z=-8.35');
  assert.ok(Math.abs(porticoSlab.minZ - mainSlab.maxZ) < 1e-6, 'Portico slab must meet main slab flush at z=+8.35');
  assert.ok(Math.abs(porticoSlab.maxZ - EXTERIOR_DIMS.porticoFrontZ) < 1e-6, 'Portico slab must meet entrance stairs flush at z=+11.40');

  // Verify ceremonial carpet runner terminates flush at MainEntrance threshold sill (z=7.44)
  const sillMinZ = EXTERIOR_DIMS.facadeFrontZ - (0.7 + 0.42) / 2;
  assert.ok(Math.abs(FLOOR_RUNNER_SPEC.maxZ - sillMinZ) < 1e-6, 'Floor runner must end flush at entrance threshold sill');
  assert.ok(Math.abs(FLOOR_RUNNER_SPEC.minZ - STAIRCASE_DIMS.startZ) < 1e-6, 'Floor runner must begin flush at lower stair flight');

  // Every Ground Floor frame slot must stand over a finished interior floor slab
  for (const slot of GROUND_FLOOR_SLOT_LAYOUT) {
    const insideSlab = FINISHED_FLOOR_SLABS.some(
      (slab) =>
        slot.position.x >= slab.minX &&
        slot.position.x <= slab.maxX &&
        slot.position.z >= slab.minZ &&
        slot.position.z <= slab.maxZ
    );
    assert.ok(insideSlab, `Slot ${slot.slotId} (${slot.position.x}, ${slot.position.z}) must lie over a finished marble floor slab`);
  }
});

const point = (x: number, y: number, z: number): Vec3Tuple => ({ x, y, z });
const unitBox = [{ id: 'unit', minX: 0, maxX: 1, minY: 2, maxY: 3, minZ: 0, maxZ: 1 }];

test('segment intersection classifies expanded origin, boundary, zero length, exterior and end-inside', () => {
  const margin = 0.125;
  const inside = point(-0.1, 2.5, 0.5);
  const boundary = point(-margin, 2.5, 0.5);
  const outside = point(-1, 2.5, 0.5);
  const hit = segmentFirstHit(inside, outside, unitBox, margin);
  assert.equal(hit?.origin, 'inside');
  assert.equal(hit.t, 0);
  assert.ok(Math.abs(hit.penetration - 0.025) < 1e-9);
  assert.deepEqual(hit.normal, point(-1, 0, 0));
  assert.equal(segmentFirstHit(boundary, outside, unitBox, margin)?.origin, 'boundary');
  assert.equal(segmentFirstHit(boundary, inside, unitBox, margin)?.t, 0);
  assert.equal(segmentFirstHit(inside, inside, unitBox, margin)?.t, 0);
  assert.equal(segmentFirstHit(outside, outside, unitBox, margin), null);
  assert.equal(segmentFirstHit(outside, boundary, unitBox, margin)?.t, 1);
  assert.equal(segmentFirstHit(outside, point(0.75, 2.5, 0.5), unitBox, margin)?.t, 0.5);
});

test('sweeps stop before near, middle and endpoint collisions using metres of clearance', () => {
  const margin = 0.125;
  for (const start of [-0.126, -1, -4]) {
    const from = point(start, 2.5, 0.5);
    const end = point(start === -4 ? -0.121 : 4, 2.5, 0.5);
    const safe = constrainCameraPosition(from, end, unitBox, margin);
    assert.ok(safe);
    assert.ok(safe.x >= from.x && safe.x <= -margin - Math.min(0.005, -margin - start) + 1e-9);
    assert.equal(isPointBlocked(safe, unitBox, margin), false);
  }
  const from = point(-0.1251, 2.5, 0.5);
  assert.deepEqual(constrainCameraPosition(from, point(-0.1249, 2.5, 0.5), unitBox, margin), from);
  assert.deepEqual(constrainCameraPosition(from, from, unitBox, margin), from);
  // Phase 2.1 regression: a close approach from within the hall cannot overshoot into the east wall.
  const near = constrainCameraPosition(point(11.2, 3.4, 5), point(25, 3.4, 5));
  assert.ok(near && near.x < 11.65 - CAMERA_CLEARANCE);
});

test('embedded origins recover deterministically outside every overlapping blocker and stay there', () => {
  const blockers = [...unitBox, { ...unitBox[0], id: 'overlap', minX: -0.2, maxX: 0.15 }];
  const origin = point(0.05, 2.5, 0.5);
  const safe = constrainCameraPosition(origin, origin, blockers, 0.05);
  assert.ok(safe);
  assert.equal(isPointBlocked(safe, blockers, 0.05), false);
  assert.ok(distance(safe, origin) < 0.32);
  assert.deepEqual(constrainCameraPosition(origin, origin, blockers, 0.05), safe);
  assert.deepEqual(constrainCameraPosition(safe, safe, blockers, 0.05), safe);
  assert.ok(constrainCameraPosition(point(0, 2.5, 0.5), origin, unitBox, 0));
});

test('pan stays connected through the five entrances and blocks both walls and underground targets', () => {
  const clear = [
    [point(0, 3.4, 14), point(0, 3.4, 5)], [point(0, 3.4, 0), point(0, 3.4, -15)],
    [point(0, 3.4, -18), point(0, 3.4, -26)], [point(0, 3.4, 0), point(20, 3.4, 0)],
    [point(0, 3.4, 0), point(-20, 3.4, 0)], [point(0, 3.4, 24), point(8, 1.4, 28)],
    [point(0, 4.4, -27), point(0, 4.6, -34)],
  ];
  for (const [from, to] of clear) {
    assert.deepEqual(clampCameraTarget(to, from), to);
    assert.equal(isSafeCameraTarget(to), true);
  }
  for (const [from, to] of [
    [point(11.5, 3, 5), point(15, 3, 5)], [point(-11.5, 3, -5), point(-15, 3, -5)],
    [point(8, 3, -22), point(8, 3, -25)], [point(0, 2, -17), point(0, -2, -17)],
    [point(5.65, 5.4, -28), point(5.65, 5.4, -30)],
  ]) {
    const safe = clampCameraTarget(to, from);
    assert.ok(safe && isSafeCameraTarget(safe) && distance(safe, to) > 0.2);
  }
  const embedded = point(12, 3.4, 5);
  const recovered = clampCameraTarget(embedded);
  assert.ok(recovered && isSafeCameraTarget(recovered) && distance(embedded, recovered) < 0.43);
  assert.deepEqual(clampCameraTarget(recovered), recovered);
});

test('expanded openings preserve central passages and catch neighbouring leaves, jambs and lintels', () => {
  for (const [from, to, offset] of [
    [point(0, 3.4, 13), point(0, 3.4, 5), point(2, 0, 0)],
    [point(0, 3.4, -5), point(0, 3.4, -11), point(3.6, 0, 0)],
    [point(0, 3.4, -21), point(0, 3.4, -26), point(3.6, 0, 0)],
    [point(-9.5, 3.4, 0), point(-14.5, 3.4, 0), point(0, 0, 2.65)],
    [point(9.5, 3.4, 0), point(14.5, 3.4, 0), point(0, 0, -2.65)],
  ]) {
    assert.equal(segmentFirstHit(from, to), null);
    const side = ({ x, y, z }: Vec3Tuple) => point(x + offset.x, y + offset.y, z + offset.z);
    assert.ok(segmentFirstHit(side(from), side(to)));
  }
  assert.equal(segmentFirstHit(point(0, 5.8, 9), point(0, 5.8, 7))?.blockerId, 'entrance-fanlight');
  assert.equal(segmentFirstHit(point(0, 8, 10.9), point(0, 14, 10.9))?.blockerId, 'portico-entablature');
  for (const side of [-1, 1]) {
    const leaf = entranceDoorLeaf(side);
    const x = leaf.hingeX + Math.cos(leaf.angle) * leaf.offsetX;
    const z = leaf.hingeZ - Math.sin(leaf.angle) * leaf.offsetX;
    assert.equal(segmentFirstHit(point(side * 1, 3, z), point(x, 3, z), MUSEUM_CAMERA_BLOCKERS, 0)?.blockerId, `door-leaf:${side}`);
  }
});

test('steps, soffits, floors and all three stair landings are swept without closing their approaches', () => {
  assert.equal(getCameraMinFloorY(0, 13.9), 0.45 + CAMERA_CLEARANCE);
  assert.equal(getCameraMinFloorY(0, 0), 1.2 + CAMERA_CLEARANCE);
  assert.equal(getCameraMinFloorY(0, -34), 4 + CAMERA_CLEARANCE);
  assert.equal(getCameraMinFloorY(5.65, -25.5), 6.8 + CAMERA_CLEARANCE);
  assert.equal(getCameraMinFloorY(5.65, -25.5, CAMERA_CLEARANCE, 3), 1.2 + CAMERA_CLEARANCE);
  assert.ok(segmentFirstHit(point(0, 2.3, 12), point(0, 0.5, 12))?.blockerId.startsWith('entry-tread:'));
  assert.ok(segmentFirstHit(point(0, 5, -31.2), point(0, 3, -31.2))?.blockerId.startsWith('lower-tread:'));
  assert.equal(segmentFirstHit(point(0, 4.8, -34), point(0, 3, -34))?.blockerId, 'stair-mid-landing');
  assert.equal(segmentFirstHit(point(0, 2.5, -17), point(0, -2, -17))?.blockerId, 'finished-north-core-floor');
  assert.equal(segmentFirstHit(point(0, 3.2, 16), point(0, 3.2, 10)), null);
  assert.equal(segmentFirstHit(point(0, 4.5, -27), point(0, 4.5, -34)), null);
  for (const side of [-1, 1]) {
    const x = side * STAIRCASE_DIMS.upperFlightCenterOffsetX;
    assert.ok(segmentFirstHit(point(x, 7.5, -29), point(x, 5.4, -29))?.blockerId.startsWith(`upper-tread:${side}:`));
    assert.ok(segmentFirstHit(point(x, 7.5, -25.5), point(x, 5, -25.5))?.blockerId.startsWith('stair-upper-landing'));
    assert.equal(segmentFirstHit(point(x, 3.1, -29), point(x, 3.1, -27)), null, 'air below the return stays open');
    assert.equal(segmentFirstHit(point(x, 7.5, -33), point(x, 7.5, -25.5)), null, 'landing approach above the return stays open');
  }
});

test('actual eased movement settles at exact waypoints for all preset pairs and arbitrary origins', () => {
  const presets = DEVELOPER_CAMERA_PRESETS;
  const manual = [
    [point(19, 3.4, 5), point(20, 3.4, 0)], [point(-19, 3.4, -5), point(-20, 3.4, 0)],
    [point(6, 4.2, 4), point(4, 3.4, 0)], [point(-7.5, 3, -19), point(-8, 3, -16)],
    [point(8, 3.4, -35), point(8.2, 3.4, -29)], [point(-1, 4.8, -32.8), point(1, 5, -34)],
    [point(5.65, 7.5, -25.6), point(4.8, 7.3, -29)], [point(-26, 4.4, 25), point(-17, 4, 28)],
    [point(0, 4.2, 9.7), point(0, 4.3, 11.9)],
  ].map(([position, target]) => ({ position, target, id: 'manual' }));
  const camera = new PerspectiveCamera();
  for (const origin of [...presets, ...manual]) {
    for (const destination of presets) {
      if (origin === destination) continue;
      const route = buildSafeTransitionPath(origin.position, origin.target, destination.position, destination.target);
      assert.ok(route?.length, `Missing route from ${JSON.stringify(origin)} to ${destination.id}`);
      for (const fast of [false, true]) {
        let start = origin;
        for (const end of route) {
          let previous = start;
          for (let frame = 1; ; frame++) {
            assert.ok(frame < 70, 'waypoint must settle');
            const animated = advanceWaypoint(start, end, frame / 60, fast);
            const { position, target } = animated.pose;
            const swept = constrainCameraPosition(previous.position, position);
            const pan = clampCameraTarget(target, previous.target);
            assert.ok(swept && distance(swept, position) < 1e-8);
            assert.ok(pan && distance(pan, target) < 1e-8);
            camera.position.set(position.x, position.y, position.z);
            camera.lookAt(target.x, target.y, target.z);
            camera.updateMatrixWorld();
            // Rebuilding a hybrid free-camera state from the rendered pose must keep the
            // lens exactly where the collision-swept transition put it and preserve its aim.
            const reconstructed = freeStateFromPose({ position, target }, 'look');
            const reapplied = poseFromFreeState(reconstructed);
            assert.deepEqual(reapplied.position, position);
            assert.deepEqual(camera.position.toArray(), [position.x, position.y, position.z]);
            const expectedDir = new Vector3(target.x - position.x, target.y - position.y, target.z - position.z).normalize();
            const actualDir = new Vector3(reapplied.target.x - position.x, reapplied.target.y - position.y, reapplied.target.z - position.z).normalize();
            assert.ok(expectedDir.dot(actualDir) > 1 - 1e-9, 'Hybrid camera state must preserve the animated view direction');
            if (animated.fraction === 1) {
              assert.equal(animated.pose, end);
              break;
            }
            previous = { ...animated.pose, id: start.id };
          }
          start = { ...end, id: start.id };
        }
        assert.deepEqual(start.position, destination.position);
        assert.deepEqual(start.target, destination.target);
      }
    }
  }
});

test('a route through a disconnected partition or an invalid endpoint is rejected', () => {
  const division = [{ id: 'division', minX: -1, maxX: 1, minY: -100, maxY: 100, minZ: -100, maxZ: 100 }];
  assert.equal(buildSafeTransitionPath(point(-3, 3, 0), point(-5, 3, 0), point(3, 3, 0), point(5, 3, 0), division), null);
  assert.equal(buildSafeTransitionPath(point(0, 3, 0), point(-5, 3, 0), point(3, 3, 0), point(5, 3, 0), division), null);
});

test('every tread matches the design and both return carriage soffits meet their landing undersides', () => {
  const s = STAIRCASE_DIMS;
  const e = EXTERIOR_DIMS;
  for (const [treads, count, riser, run, start, end] of [
    [buildExteriorStairTreads(), 8, 0.15, 0.46, e.stairsStartZ, e.porticoFrontZ],
    [buildLowerStairTreads(), 16, 0.175, s.lowerTread, s.startZ, s.midLandingMaxZ],
    [buildUpperStairTreads(), 16, 0.175, s.upperTread, s.midLandingMaxZ, STAIR_LANDING_SLABS[1].minZ],
  ] as const) {
    assert.equal(treads.length, count);
    assert.equal(verifyStairTreadContinuity(treads).valid, true);
    assert.ok(Math.abs(treads[0].frontZ - start) < 1e-8);
    assert.ok(Math.abs(treads.at(-1)!.backZ - end) < 1e-8);
    for (const t of treads) {
      assert.ok(Math.abs(t.topY - t.bottomY - riser) < 1e-8);
      assert.ok(Math.abs(Math.abs(t.backZ - t.frontZ) - run) < 1e-8);
    }
  }
  const top = STAIR_LANDING_SLABS[1];
  const mid = STAIR_LANDING_SLABS[0];
  const profile = buildUpperStairProfile();
  assert.ok(Math.abs(profile.at(-1)!.y - mid.minY) < 1e-8);
  assert.ok(Math.abs(profile.at(-2)!.y - top.minY) < 1e-8);
  assert.ok(Math.abs(upperStairSoffitY((mid.maxZ + top.minZ) / 2) - (mid.minY + top.minY) / 2) < 1e-8);
  assert.equal(INSPECTION_STAIRS.filter(({ id }) => id.startsWith('upper-tread:-1:')).length, 16);
  assert.equal(INSPECTION_STAIRS.filter(({ id }) => id.startsWith('upper-tread:1:')).length, 16);
  for (let i = 0; i < 16; i++) {
    const west = INSPECTION_STAIRS.find(({ id }) => id === `upper-tread:-1:${i}`)!;
    const east = INSPECTION_STAIRS.find(({ id }) => id === `upper-tread:1:${i}`)!;
    assert.equal(west.minX, -east.maxX);
    assert.equal(west.maxX, -east.minX);
    assert.deepEqual([west.minY, west.maxY, west.minZ, west.maxZ], [east.minY, east.maxY, east.minZ, east.maxZ]);
  }
  assert.deepEqual([ENTRANCE_CHEEKS[0].maxX, ENTRANCE_CHEEKS[1].minX], [-e.stairsWidth / 2, e.stairsWidth / 2]);
  assert.ok(Math.abs(ENTRANCE_CHEEK_CAPS[0].maxX + e.stairsWidth / 2) < 1e-8);
  assert.ok(Math.abs(ENTRANCE_CHEEK_CAPS[1].minX - e.stairsWidth / 2) < 1e-8);
});

test('malformed polygons are rejected and generated extrusions have outward, nondegenerate faces', () => {
  const p = (z: number, y: number) => ({ z, y });
  for (const invalid of [
    [p(0, 0), p(3, 3), p(0, 3), p(3, 0)], [p(0, 0), p(3, 0), p(3, 0), p(0, 2)],
    [p(0, 0), p(3, 0), p(1, 0)], [p(0, 0), p(Infinity, 0), p(0, 2)],
  ]) assert.throws(() => createExtrudedStairGeometry(invalid, 1), RangeError);
  for (const [profile, width] of [
    [buildExteriorStairProfile(), EXTERIOR_DIMS.stairsWidth], [buildLowerStairProfile(), STAIRCASE_DIMS.lowerWidth],
    [buildUpperStairProfile(), STAIRCASE_DIMS.upperFlightWidth],
  ] as const) {
    const geo = createExtrudedStairGeometry(profile, width);
    try {
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!;
      assert.ok([...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite));
      assert.ok(Math.abs(bounds.max.x - width / 2) < 1e-5 && Math.abs(bounds.min.x + width / 2) < 1e-5);
      const position = geo.getAttribute('position');
      const normal = geo.getAttribute('normal');
      let volume = 0;
      for (let i = 0; i < position.count; i += 3) {
        const a = new Vector3().fromBufferAttribute(position, i);
        const b = new Vector3().fromBufferAttribute(position, i + 1);
        const c = new Vector3().fromBufferAttribute(position, i + 2);
        const face = b.clone().sub(a).cross(c.clone().sub(a));
        assert.ok(face.length() > 1e-7);
        volume += a.dot(b.clone().cross(c)) / 6;
        face.normalize();
        for (let j = i; j < i + 3; j++) {
          const direction = new Vector3().fromBufferAttribute(normal, j);
          assert.ok(Math.abs(direction.length() - 1) < 1e-6 && direction.dot(face) > 0.9999);
        }
        if (Math.abs(a.x + width / 2) < 1e-5 && a.x === b.x && b.x === c.x) assert.ok(face.x < -0.99);
        if (Math.abs(a.x - width / 2) < 1e-5 && a.x === b.x && b.x === c.x) assert.ok(face.x > 0.99);
      }
      const twiceArea = profile.reduce((sum, a, i) => { const b = profile[(i + 1) % profile.length]; return sum + a.z * b.y - b.z * a.y; }, 0);
      assert.ok(Math.abs(volume - Math.abs(twiceArea / 2) * width) < 0.001);
    } finally { geo.dispose(); }
  }
});

test('decorative portal trim seats on the floor and backs onto masonry without closing the opening', () => {
  assert.equal(ENTRANCE_THRESHOLD.minY, ELEVATIONS.groundFloorY);
  assert.ok(Math.abs(ENTRANCE_THRESHOLD.minZ - FLOOR_RUNNER_SPEC.maxZ) < 1e-9);
  for (const portal of INSPECTION_PORTALS) {
    const [left, right, lintel] = portalPieces(portal.width, WALL_THICKNESS, portal.height);
    assert.ok(Math.abs(left.maxX + portal.width / 2) < 1e-9 && Math.abs(right.minX - portal.width / 2) < 1e-9);
    assert.equal(left.minY, -portal.height);
    assert.equal(right.minY, -portal.height);
    assert.ok(left.maxZ > WALL_THICKNESS / 2 && left.minZ < -WALL_THICKNESS / 2);
    assert.equal(lintel.minY, 0);
  }
  for (const { position: p, normal } of GROUND_FLOOR_SLOT_LAYOUT) {
    for (const side of [-1, 1]) {
      const offset = FRAME_DIMS.wallStandOff + 0.002;
      const lateral = side * FRAME_DIMS.outerWidth / 2;
      const x = p.x - normal.x * offset + normal.z * lateral;
      const z = p.z - normal.z * offset - normal.x * lateral;
      assert.ok(WALL_SEGMENTS.some((wall) => x >= wall.minX && x <= wall.maxX && z >= wall.minZ && z <= wall.maxZ && p.y >= wall.minY && p.y <= wall.maxY));
    }
  }
});

test('renderer identification distinguishes masked, confirmed hardware and confirmed software results', () => {
  assert.equal(classifyRenderer('ANGLE (Google, Vulkan SwiftShader)', true), 'software');
  assert.equal(classifyRenderer('llvmpipe', false), 'software');
  assert.equal(classifyRenderer('ANGLE (Qualcomm, Adreno 740)', true), 'hardware');
  assert.equal(classifyRenderer('Apple M4', true), 'hardware');
  assert.equal(classifyRenderer('NVIDIA GeForce', false), 'unknown');
  assert.equal(classifyRenderer('ANGLE', true), 'unknown');
  const masked = { RENDERER: 1, getExtension: () => null, getParameter: () => 'WebKit WebGL' } as unknown as WebGL2RenderingContext;
  assert.deepEqual(readRendererDetails(masked), { type: 'unknown', name: 'WebKit WebGL' });
  const denied = { RENDERER: 1, getExtension: () => { throw new Error('blocked'); }, getParameter: () => 'WebGL 2' } as unknown as WebGL2RenderingContext;
  assert.deepEqual(readRendererDetails(denied), { type: 'unknown', name: 'WebGL 2' });
});

test('context loss, restoration and repeated retry detach callbacks from former canvases', () => {
  const events: string[] = [];
  let isLost = false;
  for (let i = 0; i < 3; i++) {
    const canvas = new EventTarget();
    const dispose = observeWebGlContext(canvas, (state) => events.push(`${i}:${state}`), () => isLost);
    isLost = true;
    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lost);
    assert.equal(lost.defaultPrevented, true);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    isLost = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    dispose();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
  }
  assert.deepEqual(events, ['0:lost', '0:active', '1:lost', '1:active', '2:lost', '2:active']);
});

test('exterior staircase profile produces 8 continuous marble steps terminating flush at portico terrace', () => {
  const treads = buildExteriorStairTreads();
  assert.equal(treads.length, 8);

  const report = verifyStairTreadContinuity(treads);
  assert.equal(report.valid, true, `Exterior stair continuity failed: ${report.reason}`);

  assert.ok(Math.abs(treads[0].topY - treads[0].bottomY - 0.15) < 1e-6);
  assert.ok(Math.abs(treads[0].frontZ - treads[0].backZ - 0.46) < 1e-6);
  assert.ok(Math.abs(treads[0].frontZ - 15.08) < 1e-4);
  assert.ok(Math.abs(treads[treads.length - 1].backZ - 11.4) < 1e-4);
  assert.ok(Math.abs(treads[treads.length - 1].topY - ELEVATIONS.groundFloorY) < 1e-6);

  const profile = buildExteriorStairProfile();
  const geo = createExtrudedStairGeometry(profile, EXTERIOR_DIMS.stairsWidth);
  try {
    const pos = geo.getAttribute('position');
    assert.ok(pos.count > 0);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)));
      assert.ok(Number.isFinite(pos.getY(i)));
      assert.ok(Number.isFinite(pos.getZ(i)));
    }
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    assert.ok(Math.abs(bb.min.y - ELEVATIONS.exteriorGroundY) < 1e-4);
    assert.ok(Math.abs(bb.max.y - ELEVATIONS.groundFloorY) < 1e-4);
    assert.ok(Math.abs(bb.min.z - 11.4) < 1e-4);
    assert.ok(Math.abs(bb.max.z - 15.08) < 1e-4);
  } finally {
    geo.dispose();
  }
});

test('bifurcated internal staircase flights align flush with mid-landing and upper mezzanine landings', () => {
  const lowerTreads = buildLowerStairTreads();
  assert.equal(lowerTreads.length, 16);
  const lowerCheck = verifyStairTreadContinuity(lowerTreads);
  assert.equal(lowerCheck.valid, true, `Lower flight failed: ${lowerCheck.reason}`);
  assert.ok(Math.abs(lowerTreads[0].bottomY - ELEVATIONS.groundFloorY) < 1e-6);
  assert.ok(Math.abs(lowerTreads[15].topY - STAIRCASE_DIMS.midLandingY) < 1e-6);
  assert.ok(Math.abs(lowerTreads[0].frontZ - STAIRCASE_DIMS.startZ) < 1e-4);
  assert.ok(Math.abs(lowerTreads[15].backZ - STAIRCASE_DIMS.midLandingMaxZ) < 1e-4);

  const upperTreads = buildUpperStairTreads();
  assert.equal(upperTreads.length, 16);
  const upperEndZ = STAIRCASE_DIMS.midLandingMaxZ + STAIRCASE_DIMS.upperStepCount * STAIRCASE_DIMS.upperTread;
  const upperCheck = verifyStairTreadContinuity(upperTreads);
  assert.equal(upperCheck.valid, true, `Upper flight failed: ${upperCheck.reason}`);
  assert.ok(Math.abs(upperTreads[0].bottomY - STAIRCASE_DIMS.midLandingY) < 1e-6);
  assert.ok(Math.abs(upperTreads[15].topY - ELEVATIONS.upperFloorY) < 1e-6);
  assert.ok(Math.abs(upperTreads[0].frontZ - STAIRCASE_DIMS.midLandingMaxZ) < 1e-4);
  assert.ok(Math.abs(upperTreads[15].backZ - upperEndZ) < 1e-4);

  // Confirm landing slabs meet flights without overlap
  const midLanding = STAIR_LANDING_SLABS.find((s) => s.id === 'stair-mid-landing')!;
  const upperWest = STAIR_LANDING_SLABS.find((s) => s.id === 'stair-upper-landing-west')!;
  const upperEast = STAIR_LANDING_SLABS.find((s) => s.id === 'stair-upper-landing-east')!;
  assert.ok(Math.abs(midLanding.maxY - STAIRCASE_DIMS.midLandingY) < 1e-6);
  assert.ok(Math.abs(upperWest.minZ - upperEndZ) < 1e-4);
  assert.ok(Math.abs(upperEast.minZ - upperEndZ) < 1e-4);

  // Extruded geometries must produce strictly finite vertices and exact bounding heights
  const lowerGeo = createExtrudedStairGeometry(buildLowerStairProfile(), STAIRCASE_DIMS.lowerWidth);
  const upperGeo = createExtrudedStairGeometry(buildUpperStairProfile(), STAIRCASE_DIMS.upperFlightWidth);
  try {
    for (const geo of [lowerGeo, upperGeo]) {
      const pos = geo.getAttribute('position');
      assert.ok(pos.count > 0);
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)));
        assert.ok(Number.isFinite(pos.getY(i)));
        assert.ok(Number.isFinite(pos.getZ(i)));
      }
    }
    lowerGeo.computeBoundingBox();
    assert.ok(Math.abs(lowerGeo.boundingBox!.min.y - ELEVATIONS.groundFloorY) < 1e-4);
    assert.ok(Math.abs(lowerGeo.boundingBox!.max.y - STAIRCASE_DIMS.midLandingY) < 1e-4);

    upperGeo.computeBoundingBox();
    assert.ok(Math.abs(upperGeo.boundingBox!.max.y - ELEVATIONS.upperFloorY) < 1e-4);
  } finally {
    lowerGeo.dispose();
    upperGeo.dispose();
  }
});

test('architectural wall segments form exact corner junctions with zero volumetric overlap', () => {
  const overlaps = findWallOverlaps(WALL_SEGMENTS);
  assert.deepEqual(overlaps, [], `Detected intersecting walls: ${JSON.stringify(overlaps)}`);

  const coreWest = WALL_SEGMENTS.find((w) => w.id === 'core-west-wall')!;
  const coreEast = WALL_SEGMENTS.find((w) => w.id === 'core-east-wall')!;
  assert.equal(coreWest.minZ, -38.35);
  assert.equal(coreWest.maxZ, -8.35);
  assert.equal(coreEast.minZ, -38.35);
  assert.equal(coreEast.maxZ, -8.35);

  const westWingSouth = WALL_SEGMENTS.find((w) => w.id === 'west-wing-south')!;
  const eastWingSouth = WALL_SEGMENTS.find((w) => w.id === 'east-wing-south')!;
  assert.equal(westWingSouth.maxY, 10.0);
  assert.equal(eastWingSouth.maxY, 10.0);
});

test('camera collision blocks solid walls, columns, and ceilings while leaving all doorways open', () => {
  // Solid wall hits
  assert.ok(
    segmentFirstHit({ x: 8, y: 3.4, z: 12 }, { x: 8, y: 3.4, z: 4 }, MUSEUM_CAMERA_BLOCKERS),
    'Ray through solid front facade wall must be blocked'
  );
  assert.ok(
    segmentFirstHit({ x: -8, y: 3.4, z: -5 }, { x: -8, y: 3.4, z: -11 }, MUSEUM_CAMERA_BLOCKERS),
    'Ray through Grand Hall north pier wall must be blocked'
  );
  assert.ok(
    segmentFirstHit({ x: 0, y: 3.4, z: -15 }, { x: 0, y: 8.5, z: -15 }, MUSEUM_CAMERA_BLOCKERS),
    'Ray straight up through First Gallery ceiling must be blocked'
  );
  // Portico column hit
  assert.ok(
    segmentFirstHit({ x: -6.25, y: 3.4, z: 14 }, { x: -6.25, y: 3.4, z: 8.8 }, MUSEUM_CAMERA_BLOCKERS),
    'Ray into portico column shaft must be blocked'
  );

  // Open doorways & archways must remain completely clear
  assert.equal(
    segmentFirstHit({ x: 0, y: 3.4, z: 13.0 }, { x: 0, y: 3.4, z: 5.0 }, MUSEUM_CAMERA_BLOCKERS),
    null,
    'Main entrance doorway must remain open'
  );
  assert.equal(
    segmentFirstHit({ x: 0, y: 3.4, z: -5.0 }, { x: 0, y: 3.4, z: -11.0 }, MUSEUM_CAMERA_BLOCKERS),
    null,
    'Grand Hall to First Gallery archway must remain open'
  );
  assert.equal(
    segmentFirstHit({ x: 0, y: 3.4, z: -21.0 }, { x: 0, y: 3.4, z: -27.0 }, MUSEUM_CAMERA_BLOCKERS),
    null,
    'First Gallery to North Salon archway must remain open'
  );
  assert.equal(
    segmentFirstHit({ x: -9.5, y: 3.4, z: 0 }, { x: -14.5, y: 3.4, z: 0 }, MUSEUM_CAMERA_BLOCKERS),
    null,
    'Grand Hall to West Wing portal must remain open'
  );
  assert.equal(
    segmentFirstHit({ x: 9.5, y: 3.4, z: 0 }, { x: 14.5, y: 3.4, z: 0 }, MUSEUM_CAMERA_BLOCKERS),
    null,
    'Grand Hall to East Wing portal must remain open'
  );
});

test('camera target bounds and position constraint prevent wall clipping and underground dipping', () => {
  const clamped = clampCameraTarget({ x: 999, y: -5, z: -999 });
  assert.ok(clamped);
  assert.equal(clamped.x, CAMERA_TARGET_BOUNDS.maxX);
  assert.ok(clamped.y >= CAMERA_TARGET_BOUNDS.minY && isSafeCameraTarget(clamped));
  assert.equal(clamped.z, CAMERA_TARGET_BOUNDS.minZ);

  // Underground attempt inside Grand Hall must clamp above finished floor y=1.20
  const floorSafe = constrainCameraPosition(
    { x: 0, y: 3.2, z: 0 },
    { x: 0, y: -2.0, z: 2.0 },
    MUSEUM_CAMERA_BLOCKERS
  );
  assert.ok(floorSafe);
  assert.ok(floorSafe.y >= getCameraMinFloorY(floorSafe.x, floorSafe.z));

  // Attempting to pull camera through West wall from inside Grand Hall must stop before wall x=-11.65
  const wallSafe = constrainCameraPosition(
    { x: -6.0, y: 3.4, z: -4.0 },
    { x: -16.0, y: 3.4, z: -4.0 },
    MUSEUM_CAMERA_BLOCKERS
  );
  assert.ok(wallSafe);
  assert.ok(wallSafe.x > -11.65, `Camera escaped through west wall to x=${wallSafe.x}`);
});

test('all 12 ordered preset-to-preset camera transition paths stay clear of solid blockers', () => {
  for (const preset of DEVELOPER_CAMERA_PRESETS) {
    assert.equal(
      isPointBlocked(preset.position, MUSEUM_CAMERA_BLOCKERS, 0.2),
      false,
      `Preset "${preset.id}" camera position must not start inside a solid blocker`
    );
    const constrained = constrainCameraPosition(
      preset.position,
      preset.position,
      MUSEUM_CAMERA_BLOCKERS
    );
    assert.ok(constrained);
    const shift = Math.hypot(
      constrained.x - preset.position.x,
      constrained.y - preset.position.y,
      constrained.z - preset.position.z
    );
    assert.ok(
      shift < 0.05,
      `Preset "${preset.id}" was pulled ${shift.toFixed(2)}m by collision check to (${constrained.x.toFixed(2)}, ${constrained.y.toFixed(2)}, ${constrained.z.toFixed(2)})`
    );
  }

  let pairCount = 0;
  for (const from of DEVELOPER_CAMERA_PRESETS) {
    for (const to of DEVELOPER_CAMERA_PRESETS) {
      if (from.id === to.id) continue;
      pairCount++;
      const path = buildSafeTransitionPath(
        from.position,
        from.target,
        to.position,
        to.target,
        MUSEUM_CAMERA_BLOCKERS
      );
      assert.ok(path?.length, `Path ${from.id} -> ${to.id} must have at least one waypoint`);

      let prev = from.position;
      path.forEach((wp, idx) => {
        const hit = segmentFirstHit(prev, wp.position, MUSEUM_CAMERA_BLOCKERS, 0.2);
        assert.equal(
          hit,
          null,
          `Transition ${from.id} -> ${to.id} segment ${idx} (${prev.x},${prev.y},${prev.z}) -> (${wp.position.x},${wp.position.y},${wp.position.z}) hit ${hit?.blockerId}`
        );
        prev = wp.position;
      });
    }
  }
  assert.equal(pairCount, 12);
});
