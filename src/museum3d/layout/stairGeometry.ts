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
 * Replaces the oversized overlapping step blocks with a continuous structural waist
 * whose top forms exact risers/treads. The soffit is one straight tapered line
 * ({@link upperStairSoffitY}) that joins the mid-landing underside to the upper
 * landing underside exactly; because the two landing thicknesses differ (0.36 vs
 * 0.38m), it is deliberately not assumed to be parallel to the tread slope.
 */
export function upperStairSoffitY(z: number): number {
  const s = STAIRCASE_DIMS;
  const start = s.midLandingY - s.midLandingThickness;
  const end = ELEVATIONS.upperFloorY - s.upperLandingThickness;
  return start + (end - start) * (z - s.midLandingMaxZ) / (s.upperStepCount * s.upperTread);
}

export function buildUpperStairProfile(): readonly Point2D[] {
  const treads = buildUpperStairTreads();
  const first = treads[0];
  const last = treads[treads.length - 1];
  const points: Point2D[] = [{ z: first.frontZ, y: first.bottomY }];
  for (const t of treads) {
    points.push({ z: t.frontZ, y: t.topY });
    points.push({ z: t.backZ, y: t.topY });
  }
  // Tapered carriage: the single straight soffit joins both landing undersides.
  points.push({ z: last.backZ, y: upperStairSoffitY(last.backZ) });
  points.push({ z: first.frontZ, y: upperStairSoffitY(first.frontZ) });
  return points;
}

/** Reject invalid inputs before passing a closed polygon to Three's triangulator. */
export function assertSimpleStairProfile(profile: readonly Point2D[]): void {
  const epsilon = 1e-8;
  if (profile.length < 3) throw new RangeError('Stair profile needs at least three vertices.');
  if (profile.some(({ z, y }) => !Number.isFinite(z) || !Number.isFinite(y))) {
    throw new RangeError('Stair profile vertices must be finite.');
  }
  const cross = (a: Point2D, b: Point2D, c: Point2D) => (b.z - a.z) * (c.y - a.y) - (b.y - a.y) * (c.z - a.z);
  const overlaps = (a: number, b: number, c: number, d: number) =>
    Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d)) + epsilon;
  let area = 0;
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i];
    const b = profile[(i + 1) % profile.length];
    const c = profile[(i + 2) % profile.length];
    if (Math.hypot(b.z - a.z, b.y - a.y) <= epsilon) throw new RangeError('Stair profile has a zero-length edge.');
    if (Math.abs(cross(a, b, c)) <= epsilon && (a.z - b.z) * (c.z - b.z) + (a.y - b.y) * (c.y - b.y) > 0) {
      throw new RangeError('Stair profile doubles back on itself.');
    }
    area += cross(profile[0], a, b);
    for (let j = i + 2; j < profile.length; j++) {
      if (i === 0 && j === profile.length - 1) continue;
      const d = profile[j];
      const e = profile[(j + 1) % profile.length];
      if (overlaps(a.z, b.z, d.z, e.z) && overlaps(a.y, b.y, d.y, e.y) &&
          cross(a, b, d) * cross(a, b, e) <= epsilon ** 2 &&
          cross(d, e, a) * cross(d, e, b) <= epsilon ** 2) {
        throw new RangeError('Stair profile self-intersects.');
      }
    }
  }
  if (!Number.isFinite(area) || Math.abs(area) <= epsilon) throw new RangeError('Stair profile has invalid area.');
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
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError(`Stair width must be a positive finite number, got ${width}.`);
  }
  assertSimpleStairProfile(profile);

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

  // Earcut can connect collinear stair corners across the side caps. Discard precision-scale
  // slivers before normal generation; the risers/treads themselves have positive area.
  const positions = geo.getAttribute('position');
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const kept: number[] = [];
  const groups = geo.groups.slice();
  geo.clearGroups();
  for (const group of groups) {
    const start = kept.length;
    for (let i = group.start; i < group.start + group.count; i += 3) {
      a.fromBufferAttribute(positions, i);
      b.fromBufferAttribute(positions, i + 1).sub(a);
      c.fromBufferAttribute(positions, i + 2).sub(a);
      if (b.cross(c).lengthSq() > 1e-12) kept.push(i, i + 1, i + 2);
    }
    geo.addGroup(start, kept.length - start, group.materialIndex);
  }
  for (const name of ['position', 'uv'] as const) {
    const attribute = geo.getAttribute(name);
    const values = kept.flatMap((i) => name === 'position'
      ? [attribute.getX(i), attribute.getY(i), attribute.getZ(i)] : [attribute.getX(i), attribute.getY(i)]);
    geo.setAttribute(name, new THREE.Float32BufferAttribute(values, attribute.itemSize));
  }
  geo.deleteAttribute('normal');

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
    if (t.index !== i) return { valid: false, reason: `Unexpected index at step ${i}.` };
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
      const first = treads[0];
      if (Math.abs((t.topY - t.bottomY) - (first.topY - first.bottomY)) > eps ||
          Math.abs((t.backZ - t.frontZ) - (first.backZ - first.frontZ)) > eps) {
        return { valid: false, reason: `Inconsistent tread depth or riser height at step ${i}.` };
      }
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
