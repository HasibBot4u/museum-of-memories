import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, type Camera } from 'three';
import type { CameraPreset } from '../layout/museumCoordinates';
import {
  buildSafeTransitionPath,
  clampCameraTarget,
  constrainCameraPosition,
  distance,
  interpolate,
  type TransitionWaypoint,
} from './cameraCollision';
import {
  effectivePresetFov,
  freeStateFromPose,
  moveCameraAlongView,
  poseFromFreeState,
  rotateCamera,
  setCameraControlMode,
  strafeCamera,
  zoomOrbitCamera,
  type CameraControlMode,
  type FreeCameraState,
} from './cameraControls';

interface CameraRigProps {
  activePreset: CameraPreset;
  presetVersion: number;
  cameraMode: CameraControlMode;
  isSoftwareGl: boolean;
  onCameraStatus?: ((status: CameraStatus) => void) | undefined;
}

export type CameraStatus = 'ready' | 'moving' | 'manual' | 'blocked';

const LOOK_DRAG_SENSITIVITY = 0.0042;
const ORBIT_DRAG_SENSITIVITY = 0.0046;
const PITCH_DRAG_SENSITIVITY = 0.0036;
const PINCH_MOVE_GAIN = 2.4;
const WHEEL_LOOK_GAIN = 0.006;
const WHEEL_ORBIT_GAIN = 0.0012;
const WHEEL_PINCH_GAIN = 0.012;
const ARROW_YAW_STEP = 0.09;
const ARROW_PITCH_STEP = 0.07;
const KEY_MOVE_STEP = 0.5;
const KEY_STRAFE_STEP = 0.45;
const KEY_ZOOM_IN_FACTOR = 0.86;
const KEY_ZOOM_OUT_FACTOR = 1.18;

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function makePose(preset: CameraPreset): TransitionWaypoint | null {
  const position = constrainCameraPosition(preset.position, preset.position);
  const target = clampCameraTarget(preset.target);
  return position && target ? { position, target } : null;
}

function applyPose(camera: Camera, { position, target }: TransitionWaypoint, fov?: number) {
  camera.position.set(position.x, position.y, position.z);
  if (distance(position, target) > 1e-6) camera.lookAt(target.x, target.y, target.z);
  if (fov !== undefined && camera instanceof PerspectiveCamera) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}

interface CameraTransition {
  from: TransitionWaypoint;
  queue: readonly TransitionWaypoint[];
  index: number;
  elapsed: number;
  fromFov: number;
  toFov: number;
}

/** One verified straight segment at a time; easing has zero velocity at both ends. */
export function advanceWaypoint(from: TransitionWaypoint, to: TransitionWaypoint, elapsed: number, fast: boolean) {
  const metres = Math.max(distance(from.position, to.position), distance(from.target, to.target));
  const duration = Math.max(fast ? 0.08 : 0.20, Math.min(fast ? 0.22 : 0.95, metres / (fast ? 65 : 22)));
  if (elapsed >= duration) return { pose: to, fraction: 1 };
  const time = Math.max(0, elapsed / duration);
  const fraction = time * time * (3 - 2 * time);
  return { pose: { position: interpolate(from.position, to.position, fraction), target: interpolate(from.target, to.target, fraction) }, fraction };
}

export function CameraRig({ activePreset, presetVersion, cameraMode, isSoftwareGl, onCameraStatus }: CameraRigProps) {
  const { camera, gl, invalidate, size } = useThree();
  const pose = useRef<TransitionWaypoint | null>(null);
  const free = useRef<FreeCameraState | null>(null);
  const transition = useRef<CameraTransition | null>(null);
  const reducedMotion = useRef(false);
  const modeRef = useRef<CameraControlMode>(cameraMode);
  const presetFovRef = useRef(activePreset.fov);
  const aspectRef = useRef(1);

  const aspect = size.width / Math.max(size.height, 1);
  modeRef.current = cameraMode;
  presetFovRef.current = activePreset.fov;
  aspectRef.current = aspect;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { reducedMotion.current = media.matches; };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  // Pointer, wheel, pinch and keyboard inspection controls (Look + nearby-pivot Orbit).
  useLayoutEffect(() => {
    const element = gl.domElement;
    const previousTabIndex = element.getAttribute('tabindex');
    const previousAriaLabel = element.getAttribute('aria-label');
    const previousTouchAction = element.style.touchAction;
    element.tabIndex = 0;
    element.style.touchAction = 'none';
    element.setAttribute(
      'aria-label',
      '3D museum inspection camera. Look mode: drag to look around; scroll or pinch to move and slide along walls, floors and obstacles. Orbit mode: drag to circle a nearby point; scroll or pinch to zoom. Arrow keys rotate; W and S move or zoom; A and D strafe or rotate.'
    );

    const pointers = new Map<number, { x: number; y: number }>();
    let singlePointer: { id: number; x: number; y: number } | null = null;
    let previousPinchDistance: number | null = null;

    const beginManualInput = (): FreeCameraState | null => {
      transition.current = null;
      if (!free.current && pose.current) {
        free.current = freeStateFromPose(pose.current, modeRef.current);
      }
      onCameraStatus?.('manual');
      return free.current;
    };

    const commit = (next: FreeCameraState | null) => {
      if (!next) return;
      const current = free.current;
      if (current && next === current) return;
      free.current = next;
      const nextPose = poseFromFreeState(next);
      pose.current = nextPose;
      applyPose(camera, nextPose);
      invalidate();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      try {
        element.focus({ preventScroll: true });
      } catch {
        // Focus is best-effort for keyboard inspection controls.
      }
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic pointer events in tests or unsupported environments have no active pointer to capture.
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        singlePointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
        previousPinchDistance = null;
      } else {
        singlePointer = null;
        previousPinchDistance = null;
      }
      event.preventDefault();
    };

    const handlePointerMove = (event: PointerEvent) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const previousX = pointer.x;
      const previousY = pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;

      if (pointers.size >= 2) {
        const [first, second] = [...pointers.values()];
        const pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
        if (pinchDistance > 1e-3) {
          if (previousPinchDistance !== null) {
            const scale = pinchDistance / previousPinchDistance;
            if (Number.isFinite(scale) && scale > 0 && Math.abs(scale - 1) > 1e-4) {
              const state = free.current ?? beginManualInput();
              if (!state) return;
              if (state.mode === 'orbit') {
                commit(zoomOrbitCamera(state, 1 / scale));
              } else {
                const travel = clampNumber((scale - 1) * PINCH_MOVE_GAIN, -1.2, 1.2);
                commit(moveCameraAlongView(state, travel));
              }
              event.preventDefault();
            }
          }
          previousPinchDistance = pinchDistance;
        } else {
          previousPinchDistance = null;
        }
        singlePointer = null;
        return;
      }

      if (pointers.size === 1 && singlePointer?.id === event.pointerId) {
        const dx = event.clientX - previousX;
        const dy = event.clientY - previousY;
        singlePointer.x = event.clientX;
        singlePointer.y = event.clientY;
        if (dx !== 0 || dy !== 0) {
          const state = free.current ?? beginManualInput();
          if (!state) return;
          const yawSensitivity = state.mode === 'orbit' ? ORBIT_DRAG_SENSITIVITY : LOOK_DRAG_SENSITIVITY;
          commit(rotateCamera(state, dx * yawSensitivity, -dy * PITCH_DRAG_SENSITIVITY));
          event.preventDefault();
        }
      }
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.delete(event.pointerId);
      try {
        if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic or already-released pointer captures.
      }
      if (pointers.size < 2) previousPinchDistance = null;
      if (pointers.size === 1) {
        const [id, remaining] = [...pointers.entries()][0];
        singlePointer = { id, x: remaining.x, y: remaining.y };
      } else {
        singlePointer = null;
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const delta = clampNumber(event.deltaY * unit, -240, 240);
      if (delta === 0) return;
      const state = beginManualInput();
      if (!state) return;
      if (state.mode === 'orbit') {
        const factor = Math.exp(delta * (event.ctrlKey ? WHEEL_PINCH_GAIN : WHEEL_ORBIT_GAIN));
        commit(zoomOrbitCamera(state, factor));
      } else {
        const travel = clampNumber(-delta * (event.ctrlKey ? WHEEL_PINCH_GAIN : WHEEL_LOOK_GAIN), -1.5, 1.5);
        commit(moveCameraAlongView(state, travel));
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].includes(key)) return;
      const state = beginManualInput();
      if (!state) return;
      event.preventDefault();
      if (key === 'ArrowLeft') commit(rotateCamera(state, -ARROW_YAW_STEP, 0));
      else if (key === 'ArrowRight') commit(rotateCamera(state, ARROW_YAW_STEP, 0));
      else if (key === 'ArrowUp') commit(rotateCamera(state, 0, ARROW_PITCH_STEP));
      else if (key === 'ArrowDown') commit(rotateCamera(state, 0, -ARROW_PITCH_STEP));
      else if (key === 'w') commit(state.mode === 'orbit' ? zoomOrbitCamera(state, KEY_ZOOM_IN_FACTOR) : moveCameraAlongView(state, KEY_MOVE_STEP));
      else if (key === 's') commit(state.mode === 'orbit' ? zoomOrbitCamera(state, KEY_ZOOM_OUT_FACTOR) : moveCameraAlongView(state, -KEY_MOVE_STEP));
      else if (key === 'a') commit(state.mode === 'orbit' ? rotateCamera(state, -ARROW_YAW_STEP, 0) : strafeCamera(state, -KEY_STRAFE_STEP));
      else if (key === 'd') commit(state.mode === 'orbit' ? rotateCamera(state, ARROW_YAW_STEP, 0) : strafeCamera(state, KEY_STRAFE_STEP));
    };

    element.addEventListener('pointerdown', handlePointerDown);
    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerup', handlePointerEnd);
    element.addEventListener('pointercancel', handlePointerEnd);
    element.addEventListener('lostpointercapture', handlePointerEnd);
    element.addEventListener('wheel', handleWheel, { passive: false });
    element.addEventListener('keydown', handleKeyDown);

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerup', handlePointerEnd);
      element.removeEventListener('pointercancel', handlePointerEnd);
      element.removeEventListener('lostpointercapture', handlePointerEnd);
      element.removeEventListener('wheel', handleWheel);
      element.removeEventListener('keydown', handleKeyDown);
      pointers.clear();
      if (previousTabIndex === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', previousTabIndex);
      if (previousAriaLabel === null) element.removeAttribute('aria-label');
      else element.setAttribute('aria-label', previousAriaLabel);
      element.style.touchAction = previousTouchAction;
    };
  }, [camera, gl, invalidate, onCameraStatus]);

  // Toggle Look/Orbit in place without changing the lens position or view direction.
  useLayoutEffect(() => {
    modeRef.current = cameraMode;
    const state = free.current;
    if (!state || state.mode === cameraMode) return;
    const next = setCameraControlMode(state, cameraMode);
    free.current = next;
    const nextPose = poseFromFreeState(next);
    pose.current = nextPose;
    applyPose(camera, nextPose);
    invalidate();
  }, [cameraMode, camera, invalidate]);

  // Keep preset framing usable when the viewport aspect changes, without resetting manual work.
  useLayoutEffect(() => {
    const plan = transition.current;
    if (plan) {
      plan.toFov = effectivePresetFov(presetFovRef.current, aspectRef.current);
      invalidate();
      return;
    }
    if (free.current && camera instanceof PerspectiveCamera) {
      camera.fov = effectivePresetFov(presetFovRef.current, aspectRef.current);
      camera.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, invalidate, size.width, size.height]);

  useLayoutEffect(() => {
    const end = makePose(activePreset);
    if (!end) {
      transition.current = null;
      onCameraStatus?.('blocked');
      return;
    }
    const toFov = effectivePresetFov(activePreset.fov, aspectRef.current);
    if (!pose.current) {
      pose.current = end;
      free.current = freeStateFromPose(end, modeRef.current);
      applyPose(camera, end, toFov);
      onCameraStatus?.('ready');
      invalidate();
      return;
    }
    const fromState = free.current;
    const from = fromState ? poseFromFreeState(fromState) : pose.current;
    const queue = buildSafeTransitionPath(from.position, from.target, end.position, end.target);
    if (!queue?.length) {
      transition.current = null;
      onCameraStatus?.('blocked');
      return;
    }
    transition.current = {
      from,
      queue,
      index: 0,
      elapsed: 0,
      fromFov: camera instanceof PerspectiveCamera ? camera.fov : toFov,
      toFov,
    };
    free.current = null;
    onCameraStatus?.('moving');
    invalidate();
  }, [activePreset, presetVersion, camera, invalidate, onCameraStatus]);

  useFrame((_, delta) => {
    const plan = transition.current;
    const previous = pose.current;
    if (!plan || !previous) return;
    plan.elapsed += Math.min(delta, 0.05);
    const { pose: moved, fraction } = advanceWaypoint(plan.from, plan.queue[plan.index], plan.elapsed, isSoftwareGl || reducedMotion.current);
    const position = constrainCameraPosition(previous.position, moved.position);
    const target = clampCameraTarget(moved.target, previous.target);
    if (!position || !target || distance(position, moved.position) > 1e-6 || distance(target, moved.target) > 1e-6) {
      transition.current = null;
      free.current = freeStateFromPose(previous, modeRef.current);
      onCameraStatus?.('blocked');
      invalidate();
      return;
    }
    pose.current = moved;
    applyPose(camera, moved, plan.fromFov + (plan.toFov - plan.fromFov) * (plan.index + fraction) / plan.queue.length);
    if (fraction === 1) {
      plan.from = moved;
      plan.elapsed = 0;
      plan.index++;
      if (plan.index === plan.queue.length) {
        transition.current = null;
        free.current = freeStateFromPose(moved, modeRef.current);
        onCameraStatus?.('ready');
        return;
      }
    }
    invalidate();
  });

  return null;
}
