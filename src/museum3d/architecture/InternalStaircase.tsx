import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { BalustradeRun } from '../components/DecorativeTrim';
import { MID_LANDING_PIER_XS, MID_LANDING_PIER_Z, STAIR_RAILS, UPPER_LANDING_SUPPORT_Z } from '../layout/inspectionGeometry';
import {
  ELEVATIONS,
  STAIRCASE_DIMS,
} from '../layout/museumDimensions';
import {
  aabbCenterAndSize,
  STAIR_LANDING_SLABS,
} from '../layout/museumStructure';
import {
  buildLowerStairProfile,
  buildLowerStairTreads,
  buildUpperStairProfile,
  buildUpperStairTreads,
  createExtrudedStairGeometry,
} from '../layout/stairGeometry';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface InternalStaircaseProps {
  materials: MuseumMaterialSet;
}

/**
 * Monumental bifurcated palace staircase inside the double-height North Salon.
 *
 * Engineered with unified extruded profiles (zero overlapping step blocks):
 * - Lower central flight: 16 steps × 0.175m = 2.80m (y: 1.20 -> 4.00, z: -26.40 -> -31.84)
 * - Broad mid-landing: y = 4.00 (single slab, exact boundary at z = -31.84)
 * - Twin upper return flights: 16 steps × 0.175m = 2.80m (y: 4.00 -> 6.80, z: -31.84 -> -26.72)
 * - Upper mezzanine landings: y = 6.80 (exact boundary at z = -26.72)
 * - All carpet treads rendered via ONE InstancedMesh to minimize draw calls.
 */
export function InternalStaircase({ materials }: InternalStaircaseProps) {
  const s = STAIRCASE_DIMS;
  const floorY = ELEVATIONS.groundFloorY;
  const lowerEndZ = s.startZ - s.lowerStepCount * s.lowerTread; // -31.84

  const lowerStairGeo = useMemo(
    () => createExtrudedStairGeometry(buildLowerStairProfile(), s.lowerWidth),
    [s.lowerWidth]
  );
  const upperStairGeo = useMemo(
    () => createExtrudedStairGeometry(buildUpperStairProfile(), s.upperFlightWidth),
    [s.upperFlightWidth]
  );

  // Shared carpet tread strip geometry for all 48 stair treads (16 lower + 16 west + 16 east)
  const unitBoxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const runnerMeshRef = useRef<THREE.InstancedMesh>(null);

  const lowerTreads = useMemo(() => buildLowerStairTreads(), []);
  const upperTreads = useMemo(() => buildUpperStairTreads(), []);
  const totalRunnerInstances = lowerTreads.length + upperTreads.length * 2;

  useEffect(() => {
    return () => {
      lowerStairGeo.dispose();
      upperStairGeo.dispose();
      unitBoxGeo.dispose();
    };
  }, [lowerStairGeo, upperStairGeo, unitBoxGeo]);

  useLayoutEffect(() => {
    const mesh = runnerMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;

    // Lower flight burgundy carpet treads (exact non-overlapping tread span)
    for (const t of lowerTreads) {
      const zCenter = (t.frontZ + t.backZ) / 2;
      const treadDepth = Math.abs(t.backZ - t.frontZ) - 0.01;
      dummy.position.set(0, t.topY + 0.008, zCenter);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.5, 0.016, treadDepth);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }

    // Twin upper return flight burgundy carpet treads
    for (const side of [-1, 1]) {
      const fx = side * s.upperFlightCenterOffsetX;
      for (const t of upperTreads) {
        const zCenter = (t.frontZ + t.backZ) / 2;
        const treadDepth = Math.abs(t.backZ - t.frontZ) - 0.01;
        dummy.position.set(fx, t.topY + 0.008, zCenter);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.28, 0.016, treadDepth);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [lowerTreads, upperTreads, s.upperFlightCenterOffsetX]);

  const midLanding = aabbCenterAndSize(STAIR_LANDING_SLABS[0]);
  const upperWestLanding = aabbCenterAndSize(STAIR_LANDING_SLABS[1]);
  const upperEastLanding = aabbCenterAndSize(STAIR_LANDING_SLABS[2]);

  return (
    <group name="internal-staircase">
      {/* 1. Unified Extruded Lower Central Flight */}
      <mesh
        geometry={lowerStairGeo}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      />

      {/* Sloped balustrades flanking lower central flight */}
      {STAIR_RAILS.map(({ id, ...rail }) => <BalustradeRun key={id} {...rail} materials={materials} />)}
      {[-1, 1].map((side) => {
        const bx = side * (s.lowerWidth / 2 - 0.14);
        return (
          <group key={`lower-bal-${side}`}>
            {/* Grounded bottom newel pedestal with brass orb finial */}
            <group position={[bx, floorY, s.startZ + 0.21]}>
              <mesh position={[0, 0.54, 0]} material={materials.stoneTrim} castShadow>
                <boxGeometry args={[0.42, 1.08, 0.42]} />
              </mesh>
              <mesh position={[0, 1.18, 0]} material={materials.antiqueGold}>
                <sphereGeometry args={[0.14, 12, 10]} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* 2. Broad Mid-Landing Platform (single slab flush at y = 4.00m, z = -31.84m) */}
      <mesh
        position={midLanding.position}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      >
        <boxGeometry args={midLanding.size} />
      </mesh>

      {/* Grounded square piers beneath mid-landing (top meets landing underside at y=3.64m) */}
      {MID_LANDING_PIER_XS.map((px) => {
        const pierH = STAIR_LANDING_SLABS[0].minY - floorY - 0.18;
        return (
          <group key={px}>
            <mesh
              position={[px, floorY + 0.09, MID_LANDING_PIER_Z]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <boxGeometry args={[0.92, 0.18, 0.92]} />
            </mesh>
            <mesh
              position={[px, floorY + 0.18 + pierH / 2, MID_LANDING_PIER_Z]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[0.72, pierH, 0.72]} />
            </mesh>
          </group>
        );
      })}

      {/* 3. Twin Unified Extruded Upper Return Flights */}
      {[-1, 1].map((side) => {
        const fx = side * s.upperFlightCenterOffsetX;
        const landing = side === -1 ? upperWestLanding : upperEastLanding;
        const landingSlab = side === -1 ? STAIR_LANDING_SLABS[1] : STAIR_LANDING_SLABS[2];
        const cornerPierH = STAIR_LANDING_SLABS[0].minY - floorY - 0.18;
        const colH = landingSlab.minY - floorY - 0.18;

        return (
          <group key={`upper-flight-${side}`}>
            {/* Single unified stepped marble carriage (no oversized 0.42m overlapping blocks!) */}
            <mesh
              position={[fx, 0, 0]}
              geometry={upperStairGeo}
              material={materials.lightMarble}
              castShadow
              receiveShadow
            />

            {/* Corner support pier grounding the foot of each upper return flight */}
            <mesh
              position={[fx, floorY + 0.09, lowerEndZ - 0.42]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <boxGeometry args={[0.88, 0.18, 0.88]} />
            </mesh>
            <mesh
              position={[fx, floorY + 0.18 + cornerPierH / 2, lowerEndZ - 0.42]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[0.68, cornerPierH, 0.68]} />
            </mesh>

            {/* Upper mezzanine landing deck meeting upper flight step 16 flush at z = -26.72 */}
            <mesh
              position={landing.position}
              material={materials.lightMarble}
              receiveShadow
            >
              <boxGeometry args={landing.size} />
            </mesh>

            {/* Grounded support column beneath outer upper landing edge */}
            <mesh
              position={[side * 9.6, floorY + 0.09, UPPER_LANDING_SUPPORT_Z]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <boxGeometry args={[0.72, 0.18, 0.72]} />
            </mesh>
            <mesh
              position={[side * 9.6, floorY + 0.18 + colH / 2, UPPER_LANDING_SUPPORT_Z]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <cylinderGeometry args={[0.24, 0.28, colH, 14]} />
            </mesh>
          </group>
        );
      })}

      {/* 4. Instanced burgundy carpet treads across all 48 internal steps (1 draw call!) */}
      <instancedMesh
        ref={runnerMeshRef}
        args={[unitBoxGeo, materials.burgundyRunner, totalRunnerInstances]}
        receiveShadow
      />
    </group>
  );
}
