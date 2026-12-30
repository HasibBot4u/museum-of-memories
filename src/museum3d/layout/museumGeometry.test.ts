import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSafeTransitionPath,
  CAMERA_TARGET_BOUNDS,
  clampCameraTarget,
  constrainCameraPosition,
  getCameraMinFloorY,
  isPointBlocked,
  MUSEUM_CAMERA_BLOCKERS,
  segmentFirstHit,
} from '../camera/cameraCollision';
import { GROUND_FLOOR_SLOT_LAYOUT } from './groundFloorLayout';
import { DEVELOPER_CAMERA_PRESETS } from './museumCoordinates';
import { ELEVATIONS, EXTERIOR_DIMS, STAIRCASE_DIMS } from './museumDimensions';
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
  const upperGeo = createExtrudedStairGeometry(buildUpperStairProfile(0.28), STAIRCASE_DIMS.upperFlightWidth);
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
  assert.equal(clamped.x, CAMERA_TARGET_BOUNDS.maxX);
  assert.equal(clamped.y, CAMERA_TARGET_BOUNDS.minY);
  assert.equal(clamped.z, CAMERA_TARGET_BOUNDS.minZ);

  // Underground attempt inside Grand Hall must clamp above finished floor y=1.20
  const floorSafe = constrainCameraPosition(
    { x: 0, y: 3.2, z: 0 },
    { x: 0, y: -2.0, z: 2.0 },
    MUSEUM_CAMERA_BLOCKERS
  );
  assert.ok(floorSafe.y >= getCameraMinFloorY(floorSafe.x, floorSafe.z, 0.45));

  // Attempting to pull camera through West wall from inside Grand Hall must stop before wall x=-11.65
  const wallSafe = constrainCameraPosition(
    { x: -6.0, y: 3.4, z: -4.0 },
    { x: -16.0, y: 3.4, z: -4.0 },
    MUSEUM_CAMERA_BLOCKERS
  );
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
      preset.target,
      preset.position,
      MUSEUM_CAMERA_BLOCKERS
    );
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
      assert.ok(path.length >= 1, `Path ${from.id} -> ${to.id} must have at least one waypoint`);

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
