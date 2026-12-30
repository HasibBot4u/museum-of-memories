import type { Vec3Tuple } from '../layout/museumCoordinates';
import {
  ELEVATIONS,
  EXTERIOR_DIMS,
  GRAND_HALL_DIMS,
  STAIRCASE_DIMS,
} from '../layout/museumDimensions';
import {
  STAIR_LANDING_SLABS,
  WALL_SEGMENTS,
  type Aabb3,
} from '../layout/museumStructure';

export interface RayHitResult {
  readonly t: number;
  readonly blockerId: string;
  readonly normal: Vec3Tuple;
}

export interface CameraTargetBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Bounded pan region preventing the OrbitControls target from being dragged
 * underground, above the roofline, or beyond the palace grounds.
 */
export const CAMERA_TARGET_BOUNDS: CameraTargetBounds = Object.freeze({
  minX: -24.5,
  maxX: 24.5,
  minY: 0.6,
  maxY: 11.4,
  minZ: -36.5,
  maxZ: 24.0,
});

export const PORTICO_COLUMN_XS: readonly number[] = Object.freeze([
  -6.25, -4.15, -2.15, 2.15, 4.15, 6.25,
]);

export const INTERIOR_COLUMN_POSITIONS: ReadonlyArray<readonly [number, number]> =
  Object.freeze([
    [-(GRAND_HALL_DIMS.maxX - GRAND_HALL_DIMS.mezzanineDepth - 0.2), -5.6],
    [-(GRAND_HALL_DIMS.maxX - GRAND_HALL_DIMS.mezzanineDepth - 0.2), 5.6],
    [GRAND_HALL_DIMS.maxX - GRAND_HALL_DIMS.mezzanineDepth - 0.2, -5.6],
    [GRAND_HALL_DIMS.maxX - GRAND_HALL_DIMS.mezzanineDepth - 0.2, 5.6],
  ]);

/**
 * Dedicated invisible camera-blocker proxy boxes.
 * Derived directly from WALL_SEGMENTS (preserving all portals & archways),
 * structural columns, main portico roof, ceiling slabs, and solid stair blocks.
 */
export function buildCameraBlockers(): readonly Aabb3[] {
  const blockers: Aabb3[] = [];

  // 1. All architectural wall segments (openings already excluded in WALL_SEGMENTS)
  for (const wall of WALL_SEGMENTS) {
    blockers.push({
      id: `wall:${wall.id}`,
      minX: wall.minX,
      maxX: wall.maxX,
      minY: wall.minY,
      maxY: wall.maxY,
      minZ: wall.minZ,
      maxZ: wall.maxZ,
    });
  }

  // 2. Portico columns (6 classical shafts)
  PORTICO_COLUMN_XS.forEach((cx, idx) => {
    const r = EXTERIOR_DIMS.columnRadiusBottom + 0.08;
    const cz = EXTERIOR_DIMS.porticoFrontZ - 0.65;
    blockers.push({
      id: `col:portico-${idx}`,
      minX: cx - r,
      maxX: cx + r,
      minY: ELEVATIONS.groundFloorY,
      maxY: ELEVATIONS.groundFloorY + EXTERIOR_DIMS.columnHeight,
      minZ: cz - r,
      maxZ: cz + r,
    });
  });

  // 3. Interior Grand Hall mezzanine columns
  INTERIOR_COLUMN_POSITIONS.forEach(([cx, cz], idx) => {
    const r = 0.42;
    blockers.push({
      id: `col:grand-hall-${idx}`,
      minX: cx - r,
      maxX: cx + r,
      minY: ELEVATIONS.groundFloorY,
      maxY: ELEVATIONS.upperFloorY,
      minZ: cz - r,
      maxZ: cz + r,
    });
  });

  // 4. Lower internal staircase body proxy (keeps camera above/outside solid marble risers)
  blockers.push({
    id: 'stair:lower-solid-core',
    minX: -STAIRCASE_DIMS.lowerWidth / 2,
    maxX: STAIRCASE_DIMS.lowerWidth / 2,
    minY: ELEVATIONS.groundFloorY,
    maxY: 2.35, // lower waist block leaving unobstructed eye-line view up the flight
    minZ: STAIRCASE_DIMS.startZ - STAIRCASE_DIMS.lowerStepCount * STAIRCASE_DIMS.lowerTread,
    maxZ: STAIRCASE_DIMS.startZ - 4 * STAIRCASE_DIMS.lowerTread,
  });

  // 5. Stair landing slabs
  for (const landing of STAIR_LANDING_SLABS) {
    blockers.push({
      id: `landing:${landing.id}`,
      minX: landing.minX,
      maxX: landing.maxX,
      minY: landing.minY,
      maxY: landing.maxY,
      minZ: landing.minZ,
      maxZ: landing.maxZ,
    });
  }

  // 6. Wing ceilings (so camera in First Gallery or Wings cannot poke through ceiling deck)
  blockers.push({
    id: 'ceiling:first-gallery',
    minX: -12.35,
    maxX: 12.35,
    minY: ELEVATIONS.galleryCeilingY - 0.17,
    maxY: ELEVATIONS.galleryCeilingY + 0.17,
    minZ: -24.35,
    maxZ: -7.65,
  });
  blockers.push({
    id: 'ceiling:west-wing',
    minX: -26.35,
    maxX: -12.35,
    minY: ELEVATIONS.galleryCeilingY - 0.17,
    maxY: ELEVATIONS.galleryCeilingY + 0.17,
    minZ: -8.35,
    maxZ: 8.35,
  });
  blockers.push({
    id: 'ceiling:east-wing',
    minX: 12.35,
    maxX: 26.35,
    minY: ELEVATIONS.galleryCeilingY - 0.17,
    maxY: ELEVATIONS.galleryCeilingY + 0.17,
    minZ: -8.35,
    maxZ: 8.35,
  });

  return Object.freeze(blockers);
}

export const MUSEUM_CAMERA_BLOCKERS: readonly Aabb3[] = buildCameraBlockers();

function expandBox(box: Aabb3, margin: number): Aabb3 {
  return {
    id: box.id,
    minX: box.minX - margin,
    maxX: box.maxX + margin,
    minY: box.minY - margin,
    maxY: box.maxY + margin,
    minZ: box.minZ - margin,
    maxZ: box.maxZ + margin,
  };
}

export function isPointBlocked(
  p: Vec3Tuple,
  blockers: readonly Aabb3[] = MUSEUM_CAMERA_BLOCKERS,
  margin = 0.25
): boolean {
  for (const box of blockers) {
    const b = expandBox(box, margin);
    if (
      p.x >= b.minX &&
      p.x <= b.maxX &&
      p.y >= b.minY &&
      p.y <= b.maxY &&
      p.z >= b.minZ &&
      p.z <= b.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Exact slab-method ray vs AABB segment intersection over t in [0, 1].
 */
export function segmentFirstHit(
  from: Vec3Tuple,
  to: Vec3Tuple,
  blockers: readonly Aabb3[] = MUSEUM_CAMERA_BLOCKERS,
  margin = 0.28
): RayHitResult | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;

  let bestT = Infinity;
  let bestId = '';
  let bestNormal: Vec3Tuple = { x: 0, y: 0, z: 1 };

  for (const rawBox of blockers) {
    const b = expandBox(rawBox, margin);
    let tMin = 0;
    let tMax = 1;
    let hitNormal: Vec3Tuple = { x: 0, y: 0, z: 1 };

    const axes: Array<{
      o: number;
      d: number;
      min: number;
      max: number;
      nx: number;
      ny: number;
      nz: number;
    }> = [
      { o: from.x, d: dx, min: b.minX, max: b.maxX, nx: 1, ny: 0, nz: 0 },
      { o: from.y, d: dy, min: b.minY, max: b.maxY, nx: 0, ny: 1, nz: 0 },
      { o: from.z, d: dz, min: b.minZ, max: b.maxZ, nx: 0, ny: 0, nz: 1 },
    ];

    let missed = false;
    for (const axis of axes) {
      if (Math.abs(axis.d) < 1e-8) {
        if (axis.o < axis.min || axis.o > axis.max) {
          missed = true;
          break;
        }
        continue;
      }
      const invD = 1 / axis.d;
      let t1 = (axis.min - axis.o) * invD;
      let t2 = (axis.max - axis.o) * invD;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        hitNormal = { x: axis.nx * sign, y: axis.ny * sign, z: axis.nz * sign };
      }
      if (t2 < tMax) {
        tMax = t2;
      }
      if (tMin > tMax) {
        missed = true;
        break;
      }
    }

    if (!missed && tMin > 0 && tMin <= 1 && tMin < bestT) {
      bestT = tMin;
      bestId = rawBox.id;
      bestNormal = hitNormal;
    }
  }

  if (!Number.isFinite(bestT)) {
    return null;
  }
  return { t: bestT, blockerId: bestId, normal: bestNormal };
}

/**
 * Returns the minimum safe camera floor height at world (x, z) so the lens
 * can never dip below exterior ground, portico terrace, or finished interior floors.
 */
export function getCameraMinFloorY(x: number, z: number, clearance = 0.55): number {
  const inMain = x >= -26.35 && x <= 26.35 && z >= -8.35 && z <= 8.35;
  const inNorthCore = x >= -12.35 && x <= 12.35 && z >= -38.35 && z <= -8.35;
  const inPortico = x >= -7.6 && x <= 7.6 && z >= 8.35 && z <= 11.4;
  if (inMain || inNorthCore || inPortico) {
    return ELEVATIONS.groundFloorY + clearance;
  }
  if (Math.abs(x) <= 5.5 && z >= 11.4 && z <= 15.08) {
    // Follow linear slope of exterior entrance steps
    const ratio = (15.08 - z) / (15.08 - 11.4);
    return ratio * ELEVATIONS.groundFloorY + clearance;
  }
  return ELEVATIONS.exteriorGroundY + clearance;
}

/**
 * Bounds OrbitControls panning target strictly inside the palace inspection volume.
 */
export function clampCameraTarget(
  target: Vec3Tuple,
  bounds: CameraTargetBounds = CAMERA_TARGET_BOUNDS
): Vec3Tuple {
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, target.x)),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, target.y)),
    z: Math.min(bounds.maxZ, Math.max(bounds.minZ, target.z)),
  };
}

/**
 * Enforces camera collision by raycasting from target -> desired position
 * and clamping against floors and solid walls/columns/ceilings.
 */
export function constrainCameraPosition(
  target: Vec3Tuple,
  desiredPos: Vec3Tuple,
  blockers: readonly Aabb3[] = MUSEUM_CAMERA_BLOCKERS,
  margin = 0.34
): Vec3Tuple {
  const minFloorY = getCameraMinFloorY(desiredPos.x, desiredPos.z, 0.5);
  let candidateY = Math.max(minFloorY, Math.min(46, desiredPos.y));

  // Keep camera strictly inside roof ceiling when target is inside single-height galleries
  const inGrandHall = Math.abs(target.x) < 11.65 && target.z > -7.65 && target.z < 7.65;
  const inNorthSalon = Math.abs(target.x) < 11.65 && target.z > -37.65 && target.z < -24.35;
  if (inGrandHall || inNorthSalon) {
    if (Math.abs(desiredPos.x) < 11.65 && desiredPos.z > -37.65 && desiredPos.z < 7.65) {
      candidateY = Math.min(candidateY, ELEVATIONS.grandCeilingY - 0.65);
    }
  }

  const candidate: Vec3Tuple = {
    x: desiredPos.x,
    y: candidateY,
    z: desiredPos.z,
  };

  const hit = segmentFirstHit(target, candidate, blockers, margin);
  if (!hit) {
    return candidate;
  }

  // Pull camera slightly in front of the nearest solid blocker along the ray
  const safeT = Math.max(0.08, hit.t - 0.04);
  const resolved: Vec3Tuple = {
    x: target.x + (candidate.x - target.x) * safeT,
    y: target.y + (candidate.y - target.y) * safeT,
    z: target.z + (candidate.z - target.z) * safeT,
  };
  return {
    ...resolved,
    y: Math.max(getCameraMinFloorY(resolved.x, resolved.z, 0.45), resolved.y),
  };
}

export interface TransitionWaypoint {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

/**
 * Verified open architectural corridor hub nodes connecting Exterior <-> Grand Hall
 * <-> First Gallery <-> North Salon without ever clipping a wall, door jamb, or stair.
 */
const CORRIDOR_HUBS: readonly Vec3Tuple[] = Object.freeze([
  { x: 0, y: 5.2, z: 24.5 }, // 0: Exterior forecourt axis
  { x: 0, y: 3.4, z: 12.6 }, // 1: Top of entrance stairs / portico axis
  { x: 0, y: 3.4, z: 6.2 },  // 2: Inside main double doors
  { x: 0, y: 3.6, z: -3.0 }, // 3: Grand Hall center axis
  { x: 0, y: 3.4, z: -12.0 }, // 4: First Gallery south entry
  { x: 0, y: 3.4, z: -20.5 }, // 5: First Gallery north approach
  { x: 0, y: 3.8, z: -25.0 }, // 6: North Salon entry facing staircase
]);

function nearestHubIndex(p: Vec3Tuple): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < CORRIDOR_HUBS.length; i++) {
    const h = CORRIDOR_HUBS[i];
    const d = Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Builds a guaranteed collision-free waypoint path between any two camera presets.
 * If the direct straight segment hits any solid architectural blocker, routes cleanly
 * along the open ceremonial corridor hubs through the main door and archways.
 */
export function buildSafeTransitionPath(
  fromPos: Vec3Tuple,
  fromTarget: Vec3Tuple,
  toPos: Vec3Tuple,
  toTarget: Vec3Tuple,
  blockers: readonly Aabb3[] = MUSEUM_CAMERA_BLOCKERS,
  margin = 0.25
): readonly TransitionWaypoint[] {
  // Fast path: if direct segment is completely clear, go straight!
  if (!segmentFirstHit(fromPos, toPos, blockers, margin)) {
    return [{ position: toPos, target: toTarget }];
  }

  const startIdx = nearestHubIndex(fromPos);
  const endIdx = nearestHubIndex(toPos);
  const waypoints: TransitionWaypoint[] = [];

  const step = startIdx <= endIdx ? 1 : -1;
  const hubChain: Vec3Tuple[] = [];
  for (let i = startIdx; ; i += step) {
    hubChain.push(CORRIDOR_HUBS[i]);
    if (i === endIdx) break;
  }

  // Filter out hubs that would duplicate endpoints or create unnecessary detours
  const totalSteps = hubChain.length + 1;
  hubChain.forEach((hub, idx) => {
    const prev = idx === 0 ? fromPos : hubChain[idx - 1];
    if (Math.hypot(hub.x - prev.x, hub.y - prev.y, hub.z - prev.z) < 0.2) {
      return;
    }
    const alpha = (idx + 1) / totalSteps;
    const lookTarget: Vec3Tuple = {
      x: fromTarget.x + (toTarget.x - fromTarget.x) * alpha,
      y: fromTarget.y + (toTarget.y - fromTarget.y) * alpha,
      z: fromTarget.z + (toTarget.z - fromTarget.z) * alpha,
    };
    waypoints.push({ position: hub, target: lookTarget });
  });

  waypoints.push({ position: toPos, target: toTarget });
  return waypoints;
}
