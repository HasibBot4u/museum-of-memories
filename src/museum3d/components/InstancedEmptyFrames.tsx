import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { SpatialMediaSlot } from '../layout/museumCoordinates';
import { FRAME_DIMS } from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface InstancedEmptyFramesProps {
  slots: readonly SpatialMediaSlot[];
  materials: MuseumMaterialSet;
}

/**
 * Renders all empty museum frames (100 on the Ground Floor) as clean,
 * archival empty frames with dark walnut outer molding, antique-gold inner
 * fillet, and neutral blank linen inset — strictly zero fake photos or icons.
 *
 * Uses 3 InstancedMeshes to keep draw calls minimal for mobile GPUs.
 */
export function InstancedEmptyFrames({
  slots,
  materials,
}: InstancedEmptyFramesProps) {
  const outerRef = useRef<THREE.InstancedMesh>(null);
  const filletRef = useRef<THREE.InstancedMesh>(null);
  const linenRef = useRef<THREE.InstancedMesh>(null);
  const brassPlaqueRef = useRef<THREE.InstancedMesh>(null);

  const count = slots.length;

  const geometries = useMemo(() => {
    const outer = new THREE.BoxGeometry(
      FRAME_DIMS.outerWidth,
      FRAME_DIMS.outerHeight,
      FRAME_DIMS.outerDepth
    );
    const fillet = new THREE.BoxGeometry(
      FRAME_DIMS.matWidth + 0.08,
      FRAME_DIMS.matHeight + 0.08,
      0.035
    );
    const linen = new THREE.BoxGeometry(
      FRAME_DIMS.matWidth,
      FRAME_DIMS.matHeight,
      0.02
    );
    const plaque = new THREE.BoxGeometry(0.32, 0.065, 0.025);
    return { outer, fillet, linen, plaque };
  }, []);

  useEffect(() => {
    return () => {
      geometries.outer.dispose();
      geometries.fillet.dispose();
      geometries.linen.dispose();
      geometries.plaque.dispose();
    };
  }, [geometries]);

  useLayoutEffect(() => {
    const outerMesh = outerRef.current;
    const filletMesh = filletRef.current;
    const linenMesh = linenRef.current;
    const plaqueMesh = brassPlaqueRef.current;
    if (!outerMesh || !filletMesh || !linenMesh || !plaqueMesh) return;

    const dummy = new THREE.Object3D();
    const forwardOffset = new THREE.Vector3();

    slots.forEach((slot, idx) => {
      const { x, y, z } = slot.position;
      const rotY = slot.rotationY;

      // Outer walnut frame centered at slot position
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      outerMesh.setMatrixAt(idx, dummy.matrix);

      // Antique-gold inner fillet stepped slightly forward
      forwardOffset.set(0, 0, FRAME_DIMS.outerDepth / 2 + 0.002);
      forwardOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
      dummy.position.set(
        x + forwardOffset.x,
        y + forwardOffset.y,
        z + forwardOffset.z
      );
      dummy.updateMatrix();
      filletMesh.setMatrixAt(idx, dummy.matrix);

      // Blank archival linen inset proud of fillet
      forwardOffset.set(0, 0, FRAME_DIMS.outerDepth / 2 + 0.015);
      forwardOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
      dummy.position.set(
        x + forwardOffset.x,
        y + forwardOffset.y,
        z + forwardOffset.z
      );
      dummy.updateMatrix();
      linenMesh.setMatrixAt(idx, dummy.matrix);

      // Minimal unlabelled antique-brass plaque centered beneath frame
      forwardOffset.set(0, -(FRAME_DIMS.outerHeight / 2 + 0.14), -0.02);
      forwardOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
      dummy.position.set(
        x + forwardOffset.x,
        y + forwardOffset.y,
        z + forwardOffset.z
      );
      dummy.updateMatrix();
      plaqueMesh.setMatrixAt(idx, dummy.matrix);
    });

    for (const mesh of [outerMesh, filletMesh, linenMesh, plaqueMesh]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [slots]);

  if (count === 0) {
    return null;
  }

  return (
    <group name="instanced-empty-frames">
      <instancedMesh
        ref={outerRef}
        args={[geometries.outer, materials.frameWalnut, count]}
        castShadow={false}
        receiveShadow
      />
      <instancedMesh
        ref={filletRef}
        args={[geometries.fillet, materials.antiqueGold, count]}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={linenRef}
        args={[geometries.linen, materials.linenInset, count]}
        castShadow={false}
        receiveShadow
      />
      <instancedMesh
        ref={brassPlaqueRef}
        args={[geometries.plaque, materials.antiqueGold, count]}
        castShadow={false}
        receiveShadow={false}
      />
    </group>
  );
}
