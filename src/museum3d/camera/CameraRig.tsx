import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPreset } from '../layout/museumCoordinates';

interface CameraRigProps {
  activePreset: CameraPreset;
  presetVersion: number;
  isSoftwareGl: boolean;
}

/**
 * Developer inspection camera rig built directly on Three.js OrbitControls.
 * Smoothly transitions between presets via exponential damping and yields
 * immediately when the user touches or drags the viewport.
 */
export function CameraRig({
  activePreset,
  presetVersion,
  isSoftwareGl,
}: CameraRigProps) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const transitionActiveRef = useRef(false);
  const isFirstMountRef = useRef(true);

  const desiredPos = useRef(
    new THREE.Vector3(
      activePreset.position.x,
      activePreset.position.y,
      activePreset.position.z
    )
  );
  const desiredTarget = useRef(
    new THREE.Vector3(
      activePreset.target.x,
      activePreset.target.y,
      activePreset.target.z
    )
  );
  const desiredFov = useRef(activePreset.fov);

  // Initialize OrbitControls once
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
    controls.update();

    const handleStart = () => {
      transitionActiveRef.current = false;
    };
    const handleChange = () => {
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

  // Apply or transition to selected camera preset
  useEffect(() => {
    const controls = controlsRef.current;
    desiredPos.current.set(
      activePreset.position.x,
      activePreset.position.y,
      activePreset.position.z
    );
    desiredTarget.current.set(
      activePreset.target.x,
      activePreset.target.y,
      activePreset.target.z
    );
    desiredFov.current = activePreset.fov;

    // Snap immediately on first mount or under software WebGL so screenshots settle cleanly
    if (isFirstMountRef.current || isSoftwareGl || !controls) {
      isFirstMountRef.current = false;
      camera.position.copy(desiredPos.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = desiredFov.current;
        camera.updateProjectionMatrix();
      }
      if (controls) {
        controls.target.copy(desiredTarget.current);
        controls.update();
      }
      transitionActiveRef.current = false;
      invalidate();
      return;
    }

    transitionActiveRef.current = true;
    invalidate();
  }, [activePreset, presetVersion, camera, isSoftwareGl, invalidate]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(rawDelta, 0.05);

    if (transitionActiveRef.current) {
      const lambda = 7.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, lambda, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.current.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.current.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.current.z, lambda, dt);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov.current, lambda, dt);
        camera.updateProjectionMatrix();
      }

      const posDist = camera.position.distanceTo(desiredPos.current);
      const tgtDist = controls.target.distanceTo(desiredTarget.current);
      if (posDist < 0.02 && tgtDist < 0.02) {
        camera.position.copy(desiredPos.current);
        controls.target.copy(desiredTarget.current);
        transitionActiveRef.current = false;
      } else {
        invalidate();
      }
    }

    const dampingChanged = controls.update();
    if (dampingChanged) {
      invalidate();
    }
  });

  return null;
}
