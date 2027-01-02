import { isFiniteVec3, type Vec3Tuple } from '../layout/museumCoordinates';
import { ELEVATIONS, EXTERIOR_DIMS, FIRST_GALLERY_DIMS, GRAND_HALL_DIMS, NORTH_SALON_DIMS, STAIRCASE_DIMS, WING_GALLERY_DIMS } from '../layout/museumDimensions';
import { boxPlanes, FORECOURT_WALKWAY, INSPECTION_PROJECTIONS, INSPECTION_STAIRS, type CollisionPlane, type InspectionSolid } from '../layout/inspectionGeometry';
import {
  EXTERIOR_GROUND_SLABS, FINISHED_FLOOR_SLABS, FOUNDATION_PODIUM_SLABS, STAIR_LANDING_SLABS, WALL_SEGMENTS,
} from '../layout/museumStructure';

/**
 * Lens clearance: close enough to inspect paintings and walk up to walls, but still
 * safely outside the 0.05 m near plane and far enough from look/orbit targets
 * (0.06 m target clearance) that an 0.08 m orbit pivot stays target-safe when the
 * lens is flush against a surface.
 */
export const CAMERA_CLEARANCE = 0.16;
export const CAMERA_TARGET_CLEARANCE = 0.06;
export const CAMERA_SWEEP_SKIN = 0.005; // World metres, in addition to the camera/target clearance.
const SKIN = CAMERA_SWEEP_SKIN;
const TARGET_CLEARANCE = CAMERA_TARGET_CLEARANCE;
const LOWEST_GROUND = ELEVATIONS.lawnBedTopY;
const EPSILON = 1e-9;

export const CAMERA_TARGET_BOUNDS = Object.freeze({
  minX: -36, maxX: 36, minY: 0.05, maxY: 20, minZ: -43, maxZ: 50,
});

export function buildCameraBlockers(): readonly InspectionSolid[] {
  return Object.freeze([
    ...WALL_SEGMENTS.map((wall) => ({ ...wall, id: `wall:${wall.id}` })),
    ...FOUNDATION_PODIUM_SLABS, ...FINISHED_FLOOR_SLABS, ...EXTERIOR_GROUND_SLABS, ...STAIR_LANDING_SLABS,
    ...INSPECTION_STAIRS, ...INSPECTION_PROJECTIONS,
    FORECOURT_WALKWAY,
  ].map((solid: InspectionSolid) => ({ ...solid, planes: solid.planes ?? boxPlanes(solid) })));
}

export const MUSEUM_CAMERA_BLOCKERS = buildCameraBlockers();

export function distance(a: Vec3Tuple, b: Vec3Tuple): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function interpolate(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

const dot = (a: Vec3Tuple, b: Vec3Tuple) => a.x * b.x + a.y * b.y + a.z * b.z;

function withinBroadPhase(box: InspectionSolid, a: Vec3Tuple, b: Vec3Tuple, margin: number): boolean {
  // The authored convex pieces have non-axis-aligned faces. Be conservative about their expanded corners.
  const padding = (box.planes ? margin * 2 : margin) + EPSILON;
  return Math.max(a.x, b.x) >= box.minX - padding && Math.min(a.x, b.x) <= box.maxX + padding &&
    Math.max(a.y, b.y) >= box.minY - padding && Math.min(a.y, b.y) <= box.maxY + padding &&
    Math.max(a.z, b.z) >= box.minZ - padding && Math.min(a.z, b.z) <= box.maxZ + padding;
}

function signedDepth(point: Vec3Tuple, plane: CollisionPlane, margin: number): number {
  return dot(plane.normal, point) - plane.offset - margin;
}

export interface RayHitResult {
  readonly t: number;
  readonly blockerId: string;
  readonly normal: Vec3Tuple;
  readonly origin: 'outside' | 'inside' | 'boundary';
  /** Positive only for an embedded origin; distance to the nearest expanded face. */
  readonly penetration: number;
}

export function isPointBlocked(point: Vec3Tuple, blockers = MUSEUM_CAMERA_BLOCKERS, margin = CAMERA_CLEARANCE): boolean {
  return blockers.some((box) => withinBroadPhase(box, point, point, margin) &&
    (box.planes ?? boxPlanes(box)).every((plane) => signedDepth(point, plane, margin) <= EPSILON));
}

/** Clip a segment against the expanded half-spaces of solids, including a closed boundary at t=0. */
export function segmentFirstHit(from: Vec3Tuple, to: Vec3Tuple, blockers = MUSEUM_CAMERA_BLOCKERS, margin = CAMERA_CLEARANCE): RayHitResult | null {
  const delta = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  let first: RayHitResult | null = null;
  for (const box of blockers) {
    if (!withinBroadPhase(box, from, to, margin)) continue;
    const planes = box.planes ?? boxPlanes(box);
    let enter = 0;
    let exit = 1;
    let entryNormal = planes[0].normal;
    let closest = planes[0];
    let deepestFace = -Infinity;
    for (const plane of planes) {
      const start = signedDepth(from, plane, margin);
      if (start > deepestFace) {
        closest = plane;
        deepestFace = start;
      }
      const speed = dot(plane.normal, delta);
      if (Math.abs(speed) <= EPSILON) {
        if (start > EPSILON) { enter = Infinity; break; }
      } else if (speed < 0) {
        const t = -start / speed;
        if (t > enter) { enter = t; entryNormal = plane.normal; }
      } else {
        exit = Math.min(exit, -start / speed);
      }
    }
    if (deepestFace <= EPSILON) {
      const hit: RayHitResult = { t: 0, blockerId: box.id, normal: closest.normal,
        origin: deepestFace < -EPSILON ? 'inside' : 'boundary', penetration: Math.max(0, -deepestFace) };
      if (!first || first.t > 0 || hit.penetration > first.penetration) first = hit;
    } else if (enter <= exit && (!first || enter < first.t)) {
      first = { t: enter, blockerId: box.id, normal: entryNormal, origin: 'outside', penetration: 0 };
    }
  }
  return first;
}

/** The top surface below the given height. Elevated landings do not close the air below them. */
export function getCameraMinFloorY(x: number, z: number, clearance = CAMERA_CLEARANCE, belowY = Infinity): number {
  let y: number = LOWEST_GROUND;
  for (const slab of [...FINISHED_FLOOR_SLABS, ...EXTERIOR_GROUND_SLABS, ...STAIR_LANDING_SLABS, ...INSPECTION_STAIRS, FORECOURT_WALKWAY]) {
    if (x >= slab.minX && x <= slab.maxX && z >= slab.minZ && z <= slab.maxZ && slab.maxY <= belowY) {
      y = Math.max(y, slab.maxY);
    }
  }
  return y + clearance;
}

function boundedHeight(point: Vec3Tuple, margin: number): Vec3Tuple {
  return { ...point, y: Math.max(LOWEST_GROUND + margin + SKIN, Math.min(46, point.y)) };
}

/** Nearest usable face exit among all overlapping pieces, with a bounded search at junctions. */
function recoverPoint(point: Vec3Tuple, blockers: readonly InspectionSolid[], margin: number, bounds?: (point: Vec3Tuple) => Vec3Tuple): Vec3Tuple | null {
  const bound = (candidate: Vec3Tuple) => bounds?.(boundedHeight(candidate, margin)) ?? boundedHeight(candidate, margin);
  const initial = bound(point);
  if (!isPointBlocked(initial, blockers, margin)) return initial;
  const queue = [initial];
  const visited = new Set<string>();
  for (let attempts = 0; queue.length && attempts < 96; attempts++) {
    queue.sort((a, b) => distance(initial, a) - distance(initial, b));
    const current = queue.shift()!;
    if (!isPointBlocked(current, blockers, margin)) return current;
    for (const box of blockers) {
      if (!withinBroadPhase(box, current, current, margin)) continue;
      const faces = (box.planes ?? boxPlanes(box)).map((plane) => ({ plane, depth: signedDepth(current, plane, margin) }));
      if (faces.some(({ depth }) => depth > EPSILON)) continue;
      for (const { plane: { normal }, depth } of faces) {
        const step = -depth + SKIN;
        const next = bound({ x: current.x + normal.x * step, y: current.y + normal.y * step, z: current.z + normal.z * step });
        const key = `${next.x.toFixed(4)}:${next.y.toFixed(4)}:${next.z.toFixed(4)}`;
        if (!visited.has(key)) { visited.add(key); queue.push(next); }
      }
    }
  }
  return null;
}

export function constrainCameraPosition(from: Vec3Tuple, desired: Vec3Tuple, blockers = MUSEUM_CAMERA_BLOCKERS, margin = CAMERA_CLEARANCE): Vec3Tuple | null {
  if (!isFiniteVec3(from) || !isFiniteVec3(desired)) return null;
  const start = recoverPoint(from, blockers, margin);
  if (!start) return null;
  // Recover the embedded origin and stop; the caller can sweep again from this safe point.
  if (distance(start, from) > EPSILON) return start;
  const end = boundedHeight(desired, margin);
  const length = distance(start, end);
  if (length <= EPSILON) return start;
  const hit = segmentFirstHit(start, end, blockers, margin);
  const resolved = hit ? interpolate(start, end, Math.max(0, hit.t - SKIN / length)) : end;
  return isPointBlocked(resolved, blockers, margin) ? start : resolved;
}

function boundTarget(point: Vec3Tuple): Vec3Tuple {
  const bounds = CAMERA_TARGET_BOUNDS;
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, point.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, point.y)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, point.z)),
  };
}

export function isSafeCameraTarget(point: Vec3Tuple, blockers = MUSEUM_CAMERA_BLOCKERS): boolean {
  return isFiniteVec3(point) && distance(boundTarget(point), point) <= EPSILON && !isPointBlocked(point, blockers, TARGET_CLEARANCE);
}

/** The previous safe point and the collision sweep keep a pan in its connected inspection space. */
export function clampCameraTarget(target: Vec3Tuple, previous = target, blockers = MUSEUM_CAMERA_BLOCKERS): Vec3Tuple | null {
  if (!isFiniteVec3(target) || !isFiniteVec3(previous)) return null;
  const origin = boundTarget(previous);
  const start = recoverPoint(origin, blockers, TARGET_CLEARANCE, boundTarget);
  if (!start || distance(start, origin) > EPSILON) return start;
  const resolved = constrainCameraPosition(start, boundTarget(target), blockers, TARGET_CLEARANCE);
  return resolved && isSafeCameraTarget(resolved, blockers) ? resolved : null;
}

export interface TransitionWaypoint { readonly position: Vec3Tuple; readonly target: Vec3Tuple }

const h = GRAND_HALL_DIMS;
const s = STAIRCASE_DIMS;
const e = EXTERIOR_DIMS;
const n = NORTH_SALON_DIMS;
const f = FIRST_GALLERY_DIMS;
const wingX = (WING_GALLERY_DIMS.eastMinX + WING_GALLERY_DIMS.eastMaxX) / 2;
const wingRoofExitY = ELEVATIONS.galleryCeilingY + 1.2;
/** Mid-corridor between the south facade and the portico column line. */
const porticoCorridorZ = e.facadeFrontZ + 1.2;
const INSPECTION_HUBS: readonly Vec3Tuple[] = [
  { x: 0, y: 3.3, z: e.stairsStartZ + 2 }, { x: 0, y: 3.4, z: e.porticoFrontZ + 1 }, { x: 0, y: 3.4, z: 6.2 },
  { x: 0, y: 3.4, z: 0 }, { x: 0, y: 3.4, z: -11 }, { x: 0, y: 3.4, z: -20.5 }, { x: 0, y: 3.5, z: -25.2 },
  { x: 0, y: 4.3, z: s.startZ - 3 }, { x: 0, y: 4.6, z: s.midLandingMaxZ - 1 }, { x: 0, y: 7.5, z: s.midLandingMaxZ - 1 },
  // The portico back corridor is sheltered behind the column line; hubs aligned with
  // every gap between the front columns connect valid manual poses behind the columns
  // (x ±3.15 and ±5.2 sit between neighbouring column shafts, 0 in the central bay).
  ...[3.4, 6.5, 9.0].flatMap((y) => [-6, -5.2, -3.15, 0, 3.15, 5.2, 6].map((x) => ({ x, y, z: porticoCorridorZ }))),
  ...[-1, 1].flatMap((side) => [
    { x: side * (h.maxX - 2), y: 3.4, z: 0 }, { x: side * (h.maxX + 2), y: 3.4, z: 0 },
    { x: side * 20, y: 3.4, z: 0 }, { x: side * 28, y: 3.4, z: 11 },
    { x: side * 28, y: 3.4, z: -10 }, { x: side * 14, y: 3.4, z: -40 },
    { x: side * wingX, y: wingRoofExitY, z: f.maxZ }, { x: side * wingX, y: wingRoofExitY, z: -10 },
    { x: side * 28, y: ELEVATIONS.exteriorParapetY, z: -10 }, { x: side * 28, y: ELEVATIONS.exteriorParapetY, z: 11 },
    { x: side * 13.8, y: 3.4, z: n.minZ - 0.82 },
    { x: side * 8.2, y: 3.4, z: -25.7 }, { x: side * 8.2, y: 3.4, z: -34 },
    { x: side * s.upperFlightCenterOffsetX, y: 7.45, z: -25.6 }, { x: side * s.upperFlightCenterOffsetX, y: 7.45, z: s.midLandingMaxZ - 1 },
  ]),
];

/** Deterministic shortest route in the visibility graph, including tested links to the actual endpoints. */
function findRoute(from: Vec3Tuple, to: Vec3Tuple, blockers: readonly InspectionSolid[], margin: number): Vec3Tuple[] | null {
  if (isPointBlocked(from, blockers, margin) || isPointBlocked(to, blockers, margin)) return null;
  if (!segmentFirstHit(from, to, blockers, margin)) return [to];
  const nodes = [from, to, ...INSPECTION_HUBS.filter((point) => !isPointBlocked(point, blockers, margin))];
  const costs = nodes.map(() => Infinity);
  const parents = nodes.map(() => -1);
  const remaining = new Set(nodes.map((_, index) => index));
  costs[0] = 0;
  while (remaining.size) {
    let best = -1;
    for (const index of remaining) if (costs[index] < (best < 0 ? Infinity : costs[best])) best = index;
    if (best < 0) break;
    if (best === 1) {
      const path: Vec3Tuple[] = [];
      for (let index = 1; index !== 0; index = parents[index]) path.push(nodes[index]);
      return path.reverse();
    }
    remaining.delete(best);
    for (const index of remaining) {
      const cost = costs[best] + distance(nodes[best], nodes[index]);
      if (cost >= costs[index] || segmentFirstHit(nodes[best], nodes[index], blockers, margin)) continue;
      costs[index] = cost;
      parents[index] = best;
    }
  }
  return null;
}

/** Plan lens and target independently, then combine their verified straight segments without cutting corners. */
export function buildSafeTransitionPath(
  fromPos: Vec3Tuple, fromTarget: Vec3Tuple, toPos: Vec3Tuple, toTarget: Vec3Tuple,
  blockers = MUSEUM_CAMERA_BLOCKERS, margin = CAMERA_CLEARANCE,
): readonly TransitionWaypoint[] | null {
  if (![fromPos, toPos].every((point) => isFiniteVec3(point) && distance(boundedHeight(point, margin), point) <= EPSILON) ||
      ![fromTarget, toTarget].every((point) => isSafeCameraTarget(point, blockers))) return null;
  const positions = findRoute(fromPos, toPos, blockers, margin);
  const targets = findRoute(fromTarget, toTarget, blockers, TARGET_CLEARANCE);
  if (!positions || !targets) return null;

  const distribute = (from: Vec3Tuple, points: Vec3Tuple[]) => {
    let travelled = 0;
    const lengths = points.map((point, i) => (travelled += distance(point, i === 0 ? from : points[i - 1])));
    return lengths.map((length) => travelled > EPSILON ? length / travelled : 1);
  };
  const posTimes = distribute(fromPos, positions);
  const targetTimes = distribute(fromTarget, targets);
  const at = (time: number, from: Vec3Tuple, points: Vec3Tuple[], times: number[]) => {
    const index = times.findIndex((end) => end >= time);
    const start = times[index - 1] ?? 0;
    return time === times[index] ? points[index] : interpolate(points[index - 1] ?? from, points[index], (time - start) / (times[index] - start));
  };
  let previous = { position: fromPos, target: fromTarget };
  const waypoints: TransitionWaypoint[] = [];
  for (const time of [...new Set([...posTimes, ...targetTimes])].sort((a, b) => a - b)) {
    const point = { position: at(time, fromPos, positions, posTimes), target: at(time, fromTarget, targets, targetTimes) };
    if (!isSafeCameraTarget(point.target, blockers) || segmentFirstHit(previous.position, point.position, blockers, margin) ||
        segmentFirstHit(previous.target, point.target, blockers, TARGET_CLEARANCE)) return null;
    waypoints.push(point);
    previous = point;
  }
  return waypoints;
}
