import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface BalustradeRunProps {
  start: readonly [number, number, number];
  end: readonly [number, number, number];
  height?: number;
  spacing?: number;
  materials: MuseumMaterialSet;
}

/**
 * Instanced classical stone balustrade with dark-walnut/antique-gold handrail.
 *
 * Lifecycle guarantees:
 * - Endpoint calculations depend on primitive numeric coordinates (sx, sy, sz, ex, ey, ez),
 *   never on recreated inline array references.
 * - Baluster BufferGeometry is created once per `height` and disposed exclusively in its
 *   owning useEffect cleanup (never inside the matrix-update useLayoutEffect).
 */
export function BalustradeRun({
  start,
  end,
  height = 1.02,
  spacing = 0.42,
  materials,
}: BalustradeRunProps) {
  const [sx, sy, sz] = start;
  const [ex, ey, ez] = end;
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  const runData = useMemo(() => {
    const dx = ex - sx;
    const dz = ez - sz;
    const length = Math.hypot(dx, dz);
    const dy = ey - sy;
    const angleY = -Math.atan2(dz, dx);
    const slopeAngle = Math.atan2(dy, Math.max(length, 1e-4));
    const count = Math.max(2, Math.floor(length / spacing));
    return { dx, dy, dz, length, angleY, slopeAngle, count };
  }, [sx, sy, sz, ex, ey, ez, spacing]);

  const balusterGeo = useMemo(() => {
    const h = Math.max(0.2, height - 0.24);
    return new THREE.CylinderGeometry(0.048, 0.068, h, 8);
  }, [height]);

  // Dispose geometry strictly when height changes or this component unmounts
  useEffect(() => {
    return () => {
      balusterGeo.dispose();
    };
  }, [balusterGeo]);

  // Update instance transforms without ever disposing active geometry
  useLayoutEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const balusterMidOffset = 0.14 + Math.max(0.2, height - 0.24) / 2;

    for (let i = 0; i < runData.count; i++) {
      const t = (i + 0.5) / runData.count;
      const x = sx + runData.dx * t;
      const y = sy + runData.dy * t + balusterMidOffset;
      const z = sz + runData.dz * t;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [sx, sy, sz, runData, height]);

  const midX = (sx + ex) / 2;
  const midY = (sy + ey) / 2;
  const midZ = (sz + ez) / 2;
  const railLength = Math.hypot(runData.length, runData.dy) + 0.08;

  return (
    <group>
      {/* Bottom stone curb rail */}
      <mesh
        position={[midX, midY + 0.07, midZ]}
        rotation={[0, runData.angleY, runData.slopeAngle]}
        material={materials.stoneTrim}
      >
        <boxGeometry args={[railLength, 0.14, 0.24]} />
      </mesh>

      {/* Instanced turned balusters */}
      <instancedMesh
        ref={instancedRef}
        args={[balusterGeo, materials.lightMarble, runData.count]}
      />

      {/* Top carved dark-walnut handrail */}
      <mesh
        position={[midX, midY + height - 0.06, midZ]}
        rotation={[0, runData.angleY, runData.slopeAngle]}
        material={materials.darkWalnut}
      >
        <boxGeometry args={[railLength + 0.04, 0.09, 0.26]} />
      </mesh>

      {/* Subtle antique brass top rail trim */}
      <mesh
        position={[midX, midY + height, midZ]}
        rotation={[0, runData.angleY, runData.slopeAngle]}
        material={materials.antiqueGold}
      >
        <boxGeometry args={[railLength + 0.04, 0.035, 0.09]} />
      </mesh>
    </group>
  );
}

interface WallMoldingProps {
  position: readonly [number, number, number];
  length: number;
  rotationY?: number;
  materials: MuseumMaterialSet;
}

/**
 * Ground-level walnut baseboard + dado chair rail trim strip along an interior wall.
 */
export function WainscotStrip({
  position,
  length,
  rotationY = 0,
  materials,
}: WallMoldingProps) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Baseboard plinth */}
      <mesh position={[0, 0.12, 0.04]} material={materials.darkWalnut}>
        <boxGeometry args={[length, 0.24, 0.08]} />
      </mesh>
      {/* Lower wainscot panel backing */}
      <mesh position={[0, 0.56, 0.025]} material={materials.stoneTrim}>
        <boxGeometry args={[length, 0.66, 0.05]} />
      </mesh>
      {/* Chair rail cap */}
      <mesh position={[0, 0.92, 0.055]} material={materials.darkWalnut}>
        <boxGeometry args={[length, 0.09, 0.11]} />
      </mesh>
      {/* Delicate gold pinline below rail */}
      <mesh position={[0, 0.84, 0.065]} material={materials.antiqueGold}>
        <boxGeometry args={[length, 0.025, 0.02]} />
      </mesh>
    </group>
  );
}

interface ArchOpeningHeaderProps {
  position: readonly [number, number, number];
  width: number;
  depth: number;
  rotationY?: number;
  materials: MuseumMaterialSet;
}

/**
 * Framed classical portal surround with keystone lintel and gold cornice band.
 */
export function PortalSurround({
  position,
  width,
  depth,
  rotationY = 0,
  materials,
}: ArchOpeningHeaderProps) {
  const jambW = 0.34;
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Left jamb */}
      <mesh position={[-(width / 2 + jambW / 2), -2.4, 0]} material={materials.stoneTrim}>
        <boxGeometry args={[jambW, 4.8, depth + 0.18]} />
      </mesh>
      {/* Right jamb */}
      <mesh position={[width / 2 + jambW / 2, -2.4, 0]} material={materials.stoneTrim}>
        <boxGeometry args={[jambW, 4.8, depth + 0.18]} />
      </mesh>
      {/* Lintel entablature */}
      <mesh position={[0, 0.22, 0]} material={materials.stoneTrim}>
        <boxGeometry args={[width + jambW * 2 + 0.32, 0.44, depth + 0.26]} />
      </mesh>
      {/* Antique gold frieze accent */}
      <mesh position={[0, 0.48, 0]} material={materials.antiqueGold}>
        <boxGeometry args={[width + jambW * 2 + 0.44, 0.08, depth + 0.32]} />
      </mesh>
      {/* Keystone centerpiece */}
      <mesh position={[0, 0.22, 0]} material={materials.lightMarble}>
        <boxGeometry args={[0.56, 0.64, depth + 0.38]} />
      </mesh>
    </group>
  );
}
