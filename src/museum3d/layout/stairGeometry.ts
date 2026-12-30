import * as THREE from 'three';
import { ELEVATIONS, EXTERIOR_DIMS, STAIRCASE_DIMS } from './museumDimensions';

export interface StairTreadSpec {
  readonly index: number;
  /** Z coordinate closer to the bottom/approach side of the step. */
  readonly frontZ: number;
  /** Z coordinate closer to the upper side of the step. */
  readonly backZ: number;
  /** Exact finished walking top elevation. */
  readonly topY: number;
  /** Exact riser bottom elevation. */
  readonly bottomY: number;
}

export interface Point2D {
  readonly z: number;
  readonly y: number;
}

/**
 * Exact non-overlapping tread specifications for the 8-step exterior entrance staircase.
 * Climbs from z = 15.08 (y = 0.00) northward to z = 11.40 (y = 1.20) meeting the portico flush.
 */
export function buildExteriorStairTreads(): readonly StairTreadSpec[] {
  const { stairsStepCount, stairsRiser, stairsTread, stairsStartZ } = EXTERIOR_DIMS;
  return Array.from({ length: stairsStepCount }, (_, i) => {
    const frontZ = stairsStartZ - i * stairsTread;
    const backZ = frontZ - stairsTread;
    const bottomY = ELEVATIONS.exteriorGroundY + i * stairsRiser;
    const topY = ELEVATIONS.exteriorGroundY + (i + 1) * stairsRiser;
    return { index: i, frontZ, backZ, bottomY, topY };
  });
}

/**
 * Closed 2D (z, y) side profile for a single unified extruded exterior stair body.
 * Zero overlapping blocks, zero overrun, exact 90-degree risers & treads.
 */
export function buildExteriorStairProfile(): readonly Point2D[] {
  const treads = buildExteriorStairTreads();
  const last = treads[treads.length - 1];
  const points: Point2D[] = [{ z: EXTERIOR_DIMS.stairsStartZ, y: ELEVATIONS.exteriorGroundY }];
  for (const t of treads) {
    points.push({ z: t.frontZ, y: t.topY });
    points.push({ z: t.backZ, y: t.topY });
  }
  points.push({ z: last.backZ, y: ELEVATIONS.exteriorGroundY });
  return points;
}

/**
 * Exact non-overlapping tread specifications for the 16-step lower central staircase.
 * Climbs from z = -26.40 (y = 1.20) northward to z = -31.84 (y = 4.00) meeting the mid-landing flush.
 */
export function buildLowerStairTreads(): readonly StairTreadSpec[] {
  const s = STAIRCASE_DIMS;
  return Array.from({ length: s.lowerStepCount }, (_, i) => {
    const frontZ = s.startZ - i * s.lowerTread;
    const backZ = frontZ - s.lowerTread;
    const bottomY = ELEVATIONS.groundFloorY + i * s.riser;
    const topY = ELEVATIONS.groundFloorY + (i + 1) * s.riser;
    return { index: i, frontZ, backZ, bottomY, topY };
  });
}

/**
 * Closed 2D (z, y) profile for the unified extruded lower central flight body.
 * Grounded solidly to y = 1.20m with zero internal step overlap.
 */
export function buildLowerStairProfile(): readonly Point2D[] {
  const treads = buildLowerStairTreads();
  const last = treads[treads.length - 1];
  const baseY = ELEVATIONS.groundFloorY;
  const points: Point2D[] = [{ z: STAIRCASE_DIMS.startZ, y: baseY }];
  for (const t of treads) {
    points.push({ z: t.frontZ, y: t.topY });
    points.push({ z: t.backZ, y: t.topY });
  }
  points.push({ z: last.backZ, y: baseY });
  return points;
}

/**
 * Exact non-overlapping tread specifications for each 16-step upper return flight.
 * Climbs from z = -31.84 (y = 4.00) southward to z = -26.72 (y = 6.80) meeting the upper landing flush.
 */
export function buildUpperStairTreads(): readonly StairTreadSpec[] {
  const s = STAIRCASE_DIMS;
  const startZ = s.startZ - s.lowerStepCount * s.lowerTread; // -31.84
  return Array.from({ length: s.upperStepCount }, (_, i) => {
    const frontZ = startZ + i * s.upperTread;
    const backZ = frontZ + s.upperTread;
    const bottomY = s.midLandingY + i * s.riser;
    const topY = s.midLandingY + (i + 1) * s.riser;
    return { index: i, frontZ, backZ, bottomY, topY };
  });
}

/**
 * Closed 2D (z, y) side profile for a single unified extruded upper return carriage.
 * Replaces the oversized 0.42m overlapping blocks with a continuous structural waist
 * whose top forms exact risers/treads and whose soffit parallels the stair slope.
 */
export function buildUpperStairProfile(waistThickness = 0.28): readonly Point2D[] {
  const treads = buildUpperStairTreads();
  const first = treads[0];
  const last = treads[treads.length - 1];
  const points: Point2D[] = [{ z: first.frontZ, y: first.bottomY }];
  for (const t of treads) {
    points.push({ z: t.frontZ, y: t.topY });
    points.push({ z: t.backZ, y: t.topY });
  }
  // Drop straight down flush with upper mezzanine landing soffit (thickness 0.38m)
  points.push({ z: last.backZ, y: last.topY - 0.38 });
  // Run clean sloped soffit back to meet mid-landing underside flush
  points.push({ z: first.frontZ, y: first.bottomY - waistThickness });
  return points;
}

/**
 * Converts a 2D (z, y) side profile into a Three.js ExtrudeGeometry spanning
 * `[-width/2, +width/2]` along X with exact world Z and Y coordinates.
 *
 * Mapping check:
 * - Shape X = -z, Shape Y = y
 * - Extrude depth along local +Z from 0 -> width, then translate local Z by -width/2
 * - Rotate around world Y by +Math.PI/2:
 *     (x', y', z') = (z_local, y_local, -x_local) = (x_world, y_world, z_world)
 */
export function createExtrudedStairGeometry(
  profile: readonly Point2D[],
  width: number
): THREE.ExtrudeGeometry {
  if (profile.length < 3) {
    throw new Error('Stair profile requires at least 3 vertices.');
  }
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError(`Stair width must be a positive finite number, got ${width}.`);
  }
  for (const pt of profile) {
    if (!Number.isFinite(pt.z) || !Number.isFinite(pt.y)) {
      throw new RangeError('Stair profile vertices must be finite.');
    }
  }

  const shape = new THREE.Shape();
  shape.moveTo(-profile[0].z, profile[0].y);
  for (let i = 1; i < profile.length; i++) {
    shape.lineTo(-profile[i].z, profile[i].y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);

  // Normalize ExtrudeGeometry world-meter UVs so marble veining matches floor slab scale
  const uv = geo.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
    }
    uv.needsUpdate = true;
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Utility for unit tests: verifies no consecutive stair treads overlap in Z
 * and every consecutive riser/tread meets seamlessly.
 */
export function verifyStairTreadContinuity(
  treads: readonly StairTreadSpec[],
  eps = 1e-6
): { valid: boolean; reason?: string } {
  if (treads.length === 0) {
    return { valid: false, reason: 'Empty tread list.' };
  }
  const direction = Math.sign(treads[0].backZ - treads[0].frontZ);
  if (direction === 0) {
    return { valid: false, reason: 'Zero-length tread.' };
  }

  for (let i = 0; i < treads.length; i++) {
    const t = treads[i];
    if (!Number.isFinite(t.frontZ) || !Number.isFinite(t.backZ) || !Number.isFinite(t.topY) || !Number.isFinite(t.bottomY)) {
      return { valid: false, reason: `Non-finite dimension at step ${i}.` };
    }
    if (Math.sign(t.backZ - t.frontZ) !== direction) {
      return { valid: false, reason: `Inconsistent tread direction at step ${i}.` };
    }
    if (t.topY <= t.bottomY) {
      return { valid: false, reason: `Non-positive riser height at step ${i}.` };
    }
    if (i > 0) {
      const prev = treads[i - 1];
      if (Math.abs(t.frontZ - prev.backZ) > eps) {
        return { valid: false, reason: `Tread gap/overlap between step ${i - 1} and ${i}.` };
      }
      if (Math.abs(t.bottomY - prev.topY) > eps) {
        return { valid: false, reason: `Riser gap/overlap between step ${i - 1} and ${i}.` };
      }
    }
  }
  return { valid: true };
}
