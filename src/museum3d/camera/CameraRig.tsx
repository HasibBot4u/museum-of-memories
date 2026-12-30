import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPreset, Vec3Tuple } from '../layout/museumCoordinates';
import {
  buildSafeTransitionPath,
  clampCameraTarget,
  constrainCameraPosition,
  MUSEUM_CAMERA_BLOCKERS,
  type TransitionWaypoint,
} from './cameraCollision';

interface CameraRigProps {
  activePreset: CameraPreset;
  presetVersion: number;
  isSoftwareGl: boolean;
}

function toVec3Tuple(v: THREE.Vector3): Vec3Tuple {
  return { x: v.x, y: v.y, z: v.z };
}

/**
 * Developer inspection camera rig built directly on Three.js OrbitControls.
 * - Enforces solid wall, column, ceiling, and floor collision clamping on every update.
 * - Bounds the pan target strictly inside the palace inspection volume.
 * - Transitions between presets via collision-safe waypoint paths so the lens
 *   never cuts through masonry walls, jambs, or stairs.
 * - Yields immediately when the user touches or drags the viewport.
 */
export function CameraRig({
  activePreset,
  presetVersion,
  isSoftwareGl,
}: CameraRigProps) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const waypointQueueRef = useRef<TransitionWaypoint[]>([]);
  const desiredFovRef = useRef(activePreset.fov);
  const isFirstMountRef = useRef(true);
  const isApplyingConstraintRef = useRef(false);

  const enforceBounds = (controls: OrbitControls) => {
    if (isApplyingConstraintRef.current) return;
    isApplyingConstraintRef.current = true;
    try {
      const clampedTarget = clampCameraTarget(toVec3Tuple(controls.target));
      controls.target.set(clampedTarget.x, clampedTarget.y, clampedTarget.z);

      const safePos = constrainCameraPosition(
        clampedTarget,
        toVec3Tuple(camera.position),
        MUSEUM_CAMERA_BLOCKERS
      );
      camera.position.set(safePos.x, safePos.y, safePos.z);
    } finally {
      isApplyingConstraintRef.current = false;
    }
  };

  // Initialize OrbitControls once per canvas lifecycle
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.14;
    controls.panSpeed = 0.7;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.8;
    controls.target.set(
      activePreset.target.x,
      activePreset.target.y,
      activePreset.target.z
    );
    enforceBounds(controls);
    controls.update();

    const handleStart = () => {
      // Cancel any automated waypoint glide immediately so user input always wins
      waypointQueueRef.current = [];
    };
    const handleChange = () => {
      // Only clamp live user/damping motion; automated waypoint glides are pre-verified clear
      if (waypointQueueRef.current.length === 0) {
        enforceBounds(controls);
      }
      invalidate();
    };

    controls.addEventListener('start', handleStart);
    controls.addEventListener('change', handleChange);
    controlsRef.current = controls;

    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('change', handleChange);
      controls.dispose();
      controlsRef.current = null;
    };
    // Mount once per canvas lifecycle; preset updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl, isSoftwareGl]);

  // Apply or enqueue collision-safe waypoint transition to selected camera preset
  useEffect(() => {
    const controls = controlsRef.current;
    const clampedTarget = clampCameraTarget(activePreset.target);
    const safeEndPos = constrainCameraPosition(
      clampedTarget,
      activePreset.position,
      MUSEUM_CAMERA_BLOCKERS
    );
    desiredFovRef.current = activePreset.fov;

    // Snap immediately on first mount or under software WebGL so verification captures settle cleanly
    if (isFirstMountRef.current || isSoftwareGl || !controls) {
      isFirstMountRef.current = false;
      waypointQueueRef.current = [];
      camera.position.set(safeEndPos.x, safeEndPos.y, safeEndPos.z);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = desiredFovRef.current;
        camera.updateProjectionMatrix();
      }
      if (controls) {
        controls.target.set(clampedTarget.x, clampedTarget.y, clampedTarget.z);
        controls.update();
      }
      invalidate();
      return;
    }

    const fromPos = toVec3Tuple(camera.position);
    const fromTarget = toVec3Tuple(controls.target);
    const path = buildSafeTransitionPath(
      fromPos,
      fromTarget,
      safeEndPos,
      clampedTarget,
      MUSEUM_CAMERA_BLOCKERS
    );
    waypointQueueRef.current = [...path];
    invalidate();
  }, [activePreset, presetVersion, camera, isSoftwareGl, invalidate]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(rawDelta, 0.05);
    const queue = waypointQueueRef.current;

    if (queue.length > 0) {
      const nextWp = queue[0];
      const lambda = queue.length > 1 ? 10.5 : 7.5;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, nextWp.position.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, nextWp.position.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, nextWp.position.z, lambda, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, nextWp.target.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, nextWp.target.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, nextWp.target.z, lambda, dt);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFovRef.current, lambda, dt);
        camera.updateProjectionMatrix();
      }

      const posDist = Math.hypot(
        camera.position.x - nextWp.position.x,
        camera.position.y - nextWp.position.y,
        camera.position.z - nextWp.position.z
      );
      const tgtDist = Math.hypot(
        controls.target.x - nextWp.target.x,
        controls.target.y - nextWp.target.y,
        controls.target.z - nextWp.target.z
      );

      const arriveThreshold = queue.length > 1 ? 0.35 : 0.025;
      if (posDist < arriveThreshold && (queue.length > 1 || tgtDist < 0.025)) {
        if (queue.length === 1) {
          camera.position.set(nextWp.position.x, nextWp.position.y, nextWp.position.z);
          controls.target.set(nextWp.target.x, nextWp.target.y, nextWp.target.z);
          enforceBounds(controls);
        }
        queue.shift();
      }
      invalidate();
    }

    const dampingChanged = controls.update();
    if (dampingChanged) {
      if (waypointQueueRef.current.length === 0) {
        enforceBounds(controls);
      }
      invalidate();
    }
  });

  return null;
}
