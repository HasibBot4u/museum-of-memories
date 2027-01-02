import type { InspectionSolid } from '../layout/inspectionGeometry';
import type { Vec3Tuple } from '../layout/museumCoordinates';
import {
  CAMERA_CLEARANCE,
  CAMERA_SWEEP_SKIN,
  CAMERA_TARGET_BOUNDS,
  CAMERA_TARGET_CLEARANCE,
  MUSEUM_CAMERA_BLOCKERS,
  constrainCameraPosition,
  distance,
  isPointBlocked,
  segmentFirstHit,
  type TransitionWaypoint,
} from './cameraCollision';

export type CameraControlMode = 'look' | 'orbit';

export interface OrbitState {
  /** Nearby focal point the lens circles, chosen along the current view line. */
  readonly pivot: Vec3Tuple;
  /** Maximum orbit radius requested by the user; collision may pull the lens closer. */
  readonly desiredRadius: number;
}

export interface FreeCameraState {
  /** Committed safe lens position in world metres. */
  readonly position: Vec3Tuple;
  /** View heading: 0 looks north (-Z), positive turns east (+X). */
  readonly yaw: number;
  /** View elevation in radians: positive looks up. */
  readonly pitch: number;
  readonly mode: CameraControlMode;
  readonly orbit: OrbitState | null;
}

/**
 * Inspection area for the lens. It sits strictly inside CAMERA_TARGET_BOUNDS so a
 * forward look target or orbit pivot always remains inside the safe-target region.
 */
export const CAMERA_POSITION_BOUNDS = Object.freeze({
  minX: -34,
  maxX: 34,
  minY: 0.35,
  maxY: 18,
  minZ: -41.5,
  maxZ: 47,
});

export const LOOK_TARGET_DISTANCE = 3.0;
export const LOOK_PITCH_LIMIT = 1.4;
/** Near clipping plane; sits well inside the lens clearance so close approaches never clip. */
export const CAMERA_NEAR_PLANE = 0.05;
/**
 * Orbit shares Look's pitch range so toggling modes never changes the view
 * direction or leaves a pitch that would snap on the first drag.
 */
export const ORBIT_PITCH_MIN = -LOOK_PITCH_LIMIT;
export const ORBIT_PITCH_MAX = LOOK_PITCH_LIMIT;
/** Preferred orbit radius in open space. */
export const DEFAULT_ORBIT_RADIUS = 2.8;
/** How far ahead the pivot scan looks for an obstacle before capping at the default radius. */
export const ORBIT_PIVOT_SCAN_DISTANCE = 5.0;
export const ORBIT_MAX_RADIUS = 7.5;
export const ORBIT_ABSOLUTE_MIN_RADIUS = 0.08;
export const ORBIT_MAX_STEP_RAD = 0.06;
/**
 * Orbit radius changes smoothly instead of snapping across the room. Each internal
 * step grows toward the requested radius by at most 12% and pulls in by at most 20%;
 * when a wall or chord would require a bigger jump, the lens rotates in place and
 * re-anchors its pivot along the new view ray.
 */
export const ORBIT_RADIUS_RECOVERY_RATE = 0.12;
export const ORBIT_PULL_IN_RATE = 0.2;
/** Modest radius retries tried before re-anchoring when a chord clips a nearby corner. */
const ORBIT_PULL_IN_FRACTIONS = [0.92, 0.84, 0.76, 0.68, 0.6] as const;

const EPSILON = 1e-9;

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** Unit view direction from lens toward what the camera looks at. */
export function forwardFromAngles(yaw: number, pitch: number): Vec3Tuple {
  const cosPitch = Math.cos(pitch);
  return {
    x: Math.sin(yaw) * cosPitch,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cosPitch,
  };
}

export function anglesFromDirection(direction: Vec3Tuple): { yaw: number; pitch: number } {
  const length = Math.hypot(direction.x, direction.y, direction.z);
  if (!Number.isFinite(length) || length <= EPSILON) return { yaw: 0, pitch: 0 };
  const y = clampNumber(direction.y / length, -1, 1);
  return {
    yaw: normalizeAngle(Math.atan2(direction.x, -direction.z)),
    pitch: Math.asin(y),
  };
}

export function clampLookPitch(pitch: number): number {
  return clampNumber(pitch, -LOOK_PITCH_LIMIT, LOOK_PITCH_LIMIT);
}

export function clampOrbitPitch(pitch: number): number {
  return clampNumber(pitch, ORBIT_PITCH_MIN, ORBIT_PITCH_MAX);
}

export function clampPitchForMode(mode: CameraControlMode, pitch: number): number {
  return mode === 'orbit' ? clampOrbitPitch(pitch) : clampLookPitch(pitch);
}

export function isWithinCameraPositionBounds(point: Vec3Tuple): boolean {
  const bounds = CAMERA_POSITION_BOUNDS;
  return (
    Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z) &&
    point.x >= bounds.minX - EPSILON && point.x <= bounds.maxX + EPSILON &&
    point.y >= bounds.minY - EPSILON && point.y <= bounds.maxY + EPSILON &&
    point.z >= bounds.minZ - EPSILON && point.z <= bounds.maxZ + EPSILON
  );
}

export function addScaled(origin: Vec3Tuple, direction: Vec3Tuple, distanceAlongDirection: number): Vec3Tuple {
  return {
    x: origin.x + direction.x * distanceAlongDirection,
    y: origin.y + direction.y * distanceAlongDirection,
    z: origin.z + direction.z * distanceAlongDirection,
  };
}

/** Maximum travel along a ray before leaving an axis-aligned inspection box. */
export function maxDistanceInsideBounds(
  origin: Vec3Tuple,
  direction: Vec3Tuple,
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
  maxDistance: number
): number {
  if (!(maxDistance > 0)) return 0;
  const axes: readonly ['x' | 'y' | 'z', number, number][] = [
    ['x', bounds.minX, bounds.maxX],
    ['y', bounds.minY, bounds.maxY],
    ['z', bounds.minZ, bounds.maxZ],
  ];
  let limit = maxDistance;
  for (const [axis, min, max] of axes) {
    const originValue = origin[axis];
    const directionValue = direction[axis];
    if (Math.abs(directionValue) <= EPSILON) {
      if (originValue < min - EPSILON || originValue > max + EPSILON) return 0;
      continue;
    }
    const first = (min - originValue) / directionValue;
    const second = (max - originValue) / directionValue;
    const far = Math.max(first, second);
    if (far <= 0) return 0;
    if (far < limit) limit = far;
  }
  return clampNumber(limit, 0, maxDistance);
}

/**
 * Safe aim point along the exact look ray. Used only as the transition anchor for
 * in-place look mode; the rendered direction always remains yaw/pitch.
 */
export function findSafeLookTarget(
  position: Vec3Tuple,
  yaw: number,
  pitch: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS,
  distanceLimit = LOOK_TARGET_DISTANCE
): Vec3Tuple {
  const forward = forwardFromAngles(yaw, pitch);
  const maxDistance = maxDistanceInsideBounds(position, forward, CAMERA_TARGET_BOUNDS, distanceLimit);
  const fallbackDistance = Math.max(0.05, maxDistance);
  if (maxDistance <= EPSILON) {
    return addScaled(position, forward, 0.05);
  }
  const candidate = addScaled(position, forward, fallbackDistance);
  const hit = segmentFirstHit(position, candidate, blockers, CAMERA_TARGET_CLEARANCE);
  const travel = hit ? Math.max(0, hit.t * fallbackDistance - CAMERA_SWEEP_SKIN) : fallbackDistance;
  const target = addScaled(position, forward, travel);
  if (Number.isFinite(target.x) && Number.isFinite(target.y) && Number.isFinite(target.z) &&
      !isPointBlocked(target, blockers, CAMERA_TARGET_CLEARANCE)) {
    return target;
  }
  for (let sample = travel; sample >= 0.05; sample *= 0.5) {
    const candidateTarget = addScaled(position, forward, sample);
    if (!isPointBlocked(candidateTarget, blockers, CAMERA_TARGET_CLEARANCE)) return candidateTarget;
  }
  return addScaled(position, forward, 0.05);
}

/**
 * Establish a nearby orbit pivot along the current view ray. In open space this
 * starts at DEFAULT_ORBIT_RADIUS; when facing a nearby wall, ceiling, floor or
 * inspection boundary it sits just before the lens-clearance boundary, so the
 * pivot remains a safe full-circle centre and orbit zoom-in can approach the
 * obstacle instead of stopping far short of it.
 */
export function createOrbitState(
  position: Vec3Tuple,
  yaw: number,
  pitch: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): OrbitState {
  const forward = forwardFromAngles(yaw, pitch);
  const scanDistance = maxDistanceInsideBounds(position, forward, CAMERA_POSITION_BOUNDS, ORBIT_PIVOT_SCAN_DISTANCE);
  const scanEnd = addScaled(position, forward, scanDistance);
  const hit = scanDistance > EPSILON ? segmentFirstHit(position, scanEnd, blockers, CAMERA_CLEARANCE) : null;
  const freeForward = hit ? Math.max(0, hit.t * scanDistance - CAMERA_SWEEP_SKIN) : scanDistance;
  let pivotDistance = clampNumber(
    Math.min(DEFAULT_ORBIT_RADIUS, freeForward),
    ORBIT_ABSOLUTE_MIN_RADIUS,
    DEFAULT_ORBIT_RADIUS
  );
  let pivot = addScaled(position, forward, pivotDistance);
  // Guard grazing/numeric boundary cases: keep the pivot outside the camera-clearance
  // shell when possible (it always stays outside target clearance because
  // CAMERA_CLEARANCE - ORBIT_ABSOLUTE_MIN_RADIUS = 0.08 m > CAMERA_TARGET_CLEARANCE).
  while (pivotDistance > ORBIT_ABSOLUTE_MIN_RADIUS &&
      isPointBlocked(pivot, blockers, CAMERA_CLEARANCE)) {
    pivotDistance = Math.max(ORBIT_ABSOLUTE_MIN_RADIUS, pivotDistance - 0.02);
    pivot = addScaled(position, forward, pivotDistance);
  }
  // desiredRadius matches the pivot distance so the lens starts exactly at its current
  // position instead of snapping outward on the first drag.
  return {
    pivot,
    desiredRadius: clampNumber(pivotDistance, ORBIT_ABSOLUTE_MIN_RADIUS, ORBIT_MAX_RADIUS),
  };
}

/**
 * Resolve an orbit camera position, shortening the radius before any wall,
 * ceiling, floor, column, frame, or inspection boundary. Null means the ray is
 * blocked even at the absolute minimum radius (so that angular movement can fall
 * back to an in-place re-anchor instead of pushing the lens through a solid).
 */
export function resolveOrbitPosition(
  pivot: Vec3Tuple,
  yaw: number,
  pitch: number,
  desiredRadius: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): Vec3Tuple | null {
  if (!Number.isFinite(desiredRadius) || desiredRadius < ORBIT_ABSOLUTE_MIN_RADIUS) return null;
  const forward = forwardFromAngles(yaw, pitch);
  const back = { x: -forward.x, y: -forward.y, z: -forward.z };
  const boundedRadius = maxDistanceInsideBounds(pivot, back, CAMERA_POSITION_BOUNDS, desiredRadius);
  if (boundedRadius < ORBIT_ABSOLUTE_MIN_RADIUS) return null;
  const desiredPosition = addScaled(pivot, back, boundedRadius);

  if (!isPointBlocked(pivot, blockers, CAMERA_CLEARANCE)) {
    const hit = segmentFirstHit(pivot, desiredPosition, blockers, CAMERA_CLEARANCE);
    if (!hit) return isPointBlocked(desiredPosition, blockers, CAMERA_CLEARANCE) ? null : desiredPosition;
    const safeRadius = hit.t * boundedRadius - CAMERA_SWEEP_SKIN;
    if (safeRadius < ORBIT_ABSOLUTE_MIN_RADIUS) return null;
    const candidate = addScaled(pivot, back, safeRadius);
    return isPointBlocked(candidate, blockers, CAMERA_CLEARANCE) ? null : candidate;
  }

  // Rare fallback: a pivot sitting inside the camera-clearance shell beside a wall.
  const step = 0.04;
  for (let radius = boundedRadius; radius >= ORBIT_ABSOLUTE_MIN_RADIUS - EPSILON; radius -= step) {
    const candidate = addScaled(pivot, back, Math.max(radius, ORBIT_ABSOLUTE_MIN_RADIUS));
    if (!isPointBlocked(candidate, blockers, CAMERA_CLEARANCE)) return candidate;
  }
  return null;
}

export function poseFromFreeState(
  state: FreeCameraState,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): TransitionWaypoint {
  if (state.mode === 'orbit' && state.orbit) {
    return { position: state.position, target: state.orbit.pivot };
  }
  return {
    position: state.position,
    target: findSafeLookTarget(state.position, state.yaw, state.pitch, blockers),
  };
}

export function freeStateFromPose(
  pose: TransitionWaypoint,
  mode: CameraControlMode,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  const direction = {
    x: pose.target.x - pose.position.x,
    y: pose.target.y - pose.position.y,
    z: pose.target.z - pose.position.z,
  };
  const angles = anglesFromDirection(direction);
  const yaw = normalizeAngle(angles.yaw);
  const pitch = clampPitchForMode(mode, angles.pitch);
  const base = { position: pose.position, yaw, pitch, mode };
  if (mode === 'orbit') {
    return { ...base, orbit: createOrbitState(pose.position, yaw, pitch, blockers) };
  }
  return { ...base, orbit: null };
}

/** Toggle Look/Orbit without changing the lens position or its view direction. */
export function setCameraControlMode(
  state: FreeCameraState,
  mode: CameraControlMode,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  if (state.mode === mode && (mode === 'look' || state.orbit)) return state;
  if (mode === 'orbit') {
    return {
      ...state,
      mode: 'orbit',
      orbit: createOrbitState(state.position, state.yaw, state.pitch, blockers),
    };
  }
  return { ...state, mode: 'look', orbit: null };
}

/**
 * Rotate the view in place in Look mode (never collides with walls because the
 * lens does not move). In Orbit mode, circles the nearby pivot in small verified
 * steps with automatic radius pull-in. If the requested angle is blocked all the
 * way down to the minimum radius, the camera rotates in place and re-anchors its
 * orbit pivot along the new view ray, so rotation never locks up against a wall.
 */
export function rotateCamera(
  state: FreeCameraState,
  deltaYaw: number,
  deltaPitch: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  if (!Number.isFinite(deltaYaw) || !Number.isFinite(deltaPitch)) return state;
  const yawDelta = clampNumber(deltaYaw, -Math.PI * 2, Math.PI * 2);
  const pitchDelta = clampNumber(deltaPitch, -Math.PI * 2, Math.PI * 2);
  if (state.mode === 'look' || !state.orbit) {
    if (yawDelta === 0 && pitchDelta === 0) return state;
    const yaw = normalizeAngle(state.yaw + yawDelta);
    const pitch = clampLookPitch(state.pitch + pitchDelta);
    if (yaw === state.yaw && pitch === state.pitch) return state;
    return { ...state, yaw, pitch };
  }

  const maxDelta = Math.max(Math.abs(yawDelta), Math.abs(pitchDelta));
  if (maxDelta === 0) return state;
  const steps = Math.max(1, Math.ceil(maxDelta / ORBIT_MAX_STEP_RAD));
  const stepYaw = yawDelta / steps;
  const stepPitch = pitchDelta / steps;
  let yaw = state.yaw;
  let pitch = state.pitch;
  let position = state.position;
  let orbit = state.orbit;
  let changed = false;

  const tryStep = (
    candidateYaw: number,
    candidatePitch: number
  ): { yaw: number; pitch: number; position: Vec3Tuple } | null => {
    const clampedPitch = clampOrbitPitch(candidatePitch);
    const actualRadius = distance(position, orbit.pivot);
    const targetRadius = Math.min(
      orbit.desiredRadius,
      actualRadius + Math.max(0.02, actualRadius * ORBIT_RADIUS_RECOVERY_RATE)
    );
    const minRadius = Math.max(
      ORBIT_ABSOLUTE_MIN_RADIUS,
      Math.min(actualRadius, targetRadius) * (1 - ORBIT_PULL_IN_RATE)
    );
    const attempt = (radius: number): { yaw: number; pitch: number; position: Vec3Tuple } | null => {
      const candidatePosition = resolveOrbitPosition(
        orbit.pivot,
        candidateYaw,
        clampedPitch,
        radius,
        blockers
      );
      if (!candidatePosition || !isWithinCameraPositionBounds(candidatePosition)) return null;
      // Refuse a large radial snap; the caller re-anchors in place instead.
      if (distance(candidatePosition, orbit.pivot) < minRadius - EPSILON) return null;
      if (distance(candidatePosition, position) > 1e-6 &&
          segmentFirstHit(position, candidatePosition, blockers, CAMERA_CLEARANCE)) {
        return null;
      }
      return { yaw: normalizeAngle(candidateYaw), pitch: clampedPitch, position: candidatePosition };
    };
    // First try the smoothly growing/shrinking target radius (wall-pulled by
    // resolveOrbitPosition). If the straight lens chord clips a frame, column or
    // corner, try slightly smaller radii before falling back to an in-place re-anchor.
    let accepted = attempt(targetRadius);
    if (accepted) return accepted;
    for (const fraction of ORBIT_PULL_IN_FRACTIONS) {
      const radius = targetRadius * fraction;
      if (radius < minRadius - EPSILON) break;
      accepted = attempt(radius);
      if (accepted) return accepted;
    }
    return null;
  };

  for (let step = 0; step < steps; step++) {
    const candidateYaw = normalizeAngle(yaw + stepYaw);
    const candidatePitch = pitch + stepPitch;
    let accepted = tryStep(candidateYaw, candidatePitch);
    if (!accepted && Math.abs(stepYaw) > EPSILON && Math.abs(stepPitch) > EPSILON) {
      accepted = tryStep(candidateYaw, pitch) ?? tryStep(yaw, candidatePitch);
    }
    if (accepted) {
      if (distance(accepted.position, position) <= 1e-9 &&
          Math.abs(normalizeAngle(accepted.yaw - yaw)) <= 1e-12 &&
          Math.abs(accepted.pitch - pitch) <= 1e-12) {
        break;
      }
      yaw = accepted.yaw;
      pitch = accepted.pitch;
      position = accepted.position;
      changed = true;
      continue;
    }

    const nextYaw = normalizeAngle(yaw + stepYaw);
    const nextPitch = clampOrbitPitch(pitch + stepPitch);
    if (Math.abs(normalizeAngle(nextYaw - yaw)) <= 1e-12 && Math.abs(nextPitch - pitch) <= 1e-12) break;
    yaw = nextYaw;
    pitch = nextPitch;
    orbit = createOrbitState(position, yaw, pitch, blockers);
    changed = true;
  }

  if (!changed) return state;
  return { ...state, yaw, pitch, position, orbit };
}

const SLIDE_PASSES = 4;

function clampToPositionBounds(point: Vec3Tuple): Vec3Tuple {
  const bounds = CAMERA_POSITION_BOUNDS;
  return {
    x: clampNumber(point.x, bounds.minX, bounds.maxX),
    y: clampNumber(point.y, bounds.minY, bounds.maxY),
    z: clampNumber(point.z, bounds.minZ, bounds.maxZ),
  };
}

/**
 * Sweep the lens in Look mode and slide along the first blocking surface instead
 * of stopping dead. Each accepted piece is a separately verified collision-free
 * sub-sweep; a head-on hit with no lateral component still stops at clearance.
 */
function sweepLens(
  position: Vec3Tuple,
  desired: Vec3Tuple,
  blockers: readonly InspectionSolid[]
): Vec3Tuple {
  let current = position;
  let target = clampToPositionBounds(desired);
  for (let pass = 0; pass < SLIDE_PASSES; pass++) {
    const delta = {
      x: target.x - current.x,
      y: target.y - current.y,
      z: target.z - current.z,
    };
    const length = Math.hypot(delta.x, delta.y, delta.z);
    if (length <= EPSILON) break;

    const hit = segmentFirstHit(current, target, blockers, CAMERA_CLEARANCE);
    if (!hit) {
      current = target;
      break;
    }

    const safeFraction = Math.max(0, hit.t - CAMERA_SWEEP_SKIN / length);
    const advanced = addScaled(current, delta, safeFraction);
    if (!isPointBlocked(advanced, blockers, CAMERA_CLEARANCE)) current = advanced;

    const remaining = {
      x: target.x - current.x,
      y: target.y - current.y,
      z: target.z - current.z,
    };
    const intoSurface =
      remaining.x * hit.normal.x + remaining.y * hit.normal.y + remaining.z * hit.normal.z;
    if (intoSurface >= -EPSILON) break;
    // Remove only the component that drives into the blocking surface; the
    // tangential remainder glides along walls, floors, ceilings and obstacles.
    const slide = {
      x: remaining.x - hit.normal.x * intoSurface,
      y: remaining.y - hit.normal.y * intoSurface,
      z: remaining.z - hit.normal.z * intoSurface,
    };
    if (Math.hypot(slide.x, slide.y, slide.z) <= EPSILON) break;
    target = clampToPositionBounds(addScaled(current, slide, 1));
  }

  if (current === position) {
    const fallback = constrainCameraPosition(position, clampToPositionBounds(desired), blockers, CAMERA_CLEARANCE);
    return fallback ?? position;
  }
  return isPointBlocked(current, blockers, CAMERA_CLEARANCE) ? position : current;
}

/** Move forward/back along the full 3D view direction in Look mode, sliding along obstacles. */
export function moveCameraAlongView(
  state: FreeCameraState,
  travel: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  if (state.mode !== 'look' || !Number.isFinite(travel) || travel === 0) return state;
  const forward = forwardFromAngles(state.yaw, state.pitch);
  const next = sweepLens(state.position, addScaled(state.position, forward, travel), blockers);
  if (distance(next, state.position) <= 1e-9) return state;
  return { ...state, position: next };
}

/** Strafe horizontally in Look mode with collision, sliding along obstacles. */
export function strafeCamera(
  state: FreeCameraState,
  travel: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  if (state.mode !== 'look' || !Number.isFinite(travel) || travel === 0) return state;
  const right = { x: Math.cos(state.yaw), y: 0, z: Math.sin(state.yaw) };
  const next = sweepLens(state.position, addScaled(state.position, right, travel), blockers);
  if (distance(next, state.position) <= 1e-9) return state;
  return { ...state, position: next };
}

/**
 * Zoom Orbit mode in (<1) or out (>1). Zooming in starts from the visible radius,
 * so a wall-pulled-in orbit responds immediately instead of feeling stuck.
 */
export function zoomOrbitCamera(
  state: FreeCameraState,
  factor: number,
  blockers: readonly InspectionSolid[] = MUSEUM_CAMERA_BLOCKERS
): FreeCameraState {
  if (state.mode !== 'orbit' || !state.orbit || !Number.isFinite(factor) || factor <= 0) return state;
  const desired = state.orbit.desiredRadius;
  const actual = distance(state.position, state.orbit.pivot);
  const base = factor < 1 ? Math.min(desired, actual) : Math.max(desired, actual);
  const nextDesired = clampNumber(base * factor, ORBIT_ABSOLUTE_MIN_RADIUS, ORBIT_MAX_RADIUS);
  if (Math.abs(nextDesired - desired) <= 1e-12) return state;

  const candidate = resolveOrbitPosition(state.orbit.pivot, state.yaw, state.pitch, nextDesired, blockers);
  if (!candidate || !isWithinCameraPositionBounds(candidate)) return state;
  if (distance(candidate, state.position) > 1e-6 &&
      segmentFirstHit(state.position, candidate, blockers, CAMERA_CLEARANCE)) {
    return state;
  }
  return {
    ...state,
    position: candidate,
    orbit: { ...state.orbit, desiredRadius: nextDesired },
  };
}

/** Narrow portrait screens get a modest vertical-FOV lift to keep interior framing usable. */
export function effectivePresetFov(baseFov: number, aspect: number): number {
  if (!Number.isFinite(baseFov)) return baseFov;
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const narrowness = clampNumber((1 - safeAspect) / 0.55, 0, 1);
  return Math.min(72, baseFov + narrowness * 8);
}
