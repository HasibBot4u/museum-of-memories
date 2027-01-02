import {
  aabbCenterAndSize,
  EXTERIOR_GROUND_SLABS,
  FINISHED_FLOOR_SLABS,
  FLOOR_RUNNER_SPEC,
  FOUNDATION_PODIUM_SLABS,
  WALL_SEGMENTS,
} from '../layout/museumStructure';
import { FORECOURT_WALKWAY } from '../layout/inspectionGeometry';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface MuseumFloorSystemProps {
  materials: MuseumMaterialSet;
}

/**
 * Single source of truth renderer for:
 * - Structural foundation podiums (maxY = 0.96m, strictly below finished floor)
 * - Finished cream marble slabs (maxY = 1.20m, adjacent & non-overlapping)
 * - Exterior grounds (lawn bed -0.04m, forecourt travertine 0.00m)
 * - Continuous woven burgundy runner & brass trims (y: 1.200..1.216m)
 * - Exact non-overlapping architectural walls (WALL_SEGMENTS)
 */
export function MuseumFloorSystem({ materials }: MuseumFloorSystemProps) {
  const runnerLen = FLOOR_RUNNER_SPEC.maxZ - FLOOR_RUNNER_SPEC.minZ;
  const runnerCenterZ = (FLOOR_RUNNER_SPEC.maxZ + FLOOR_RUNNER_SPEC.minZ) / 2;
  const walkway = aabbCenterAndSize(FORECOURT_WALKWAY);

  return (
    <group name="museum-structural-envelope">
      {/* 1. Exterior landscaped grounds (deliberate vertical step separation) */}
      {EXTERIOR_GROUND_SLABS.map((slab) => {
        const { position, size } = aabbCenterAndSize(slab);
        return (
          <mesh
            key={slab.id}
            name={slab.id}
            position={position}
            material={materials[slab.surface]}
            receiveShadow
          >
            <boxGeometry args={size} />
          </mesh>
        );
      })}

      {/* Central stone approach walkway slab flush on forecourt (y: 0.00..0.025m) */}
      <mesh
        name={FORECOURT_WALKWAY.id}
        position={walkway.position}
        material={materials.lightMarble}
        receiveShadow
      >
        <boxGeometry args={walkway.size} />
      </mesh>

      {/* 2. Structural foundation podiums (maxY = 0.96m, zero z-fighting with y=1.20m floor!) */}
      {FOUNDATION_PODIUM_SLABS.map((slab) => {
        const { position, size } = aabbCenterAndSize(slab);
        return (
          <mesh
            key={slab.id}
            name={slab.id}
            position={position}
            material={materials[slab.surface]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={size} />
          </mesh>
        );
      })}

      {/* 3. Continuous non-overlapping finished marble slabs (top strictly at y = 1.20m) */}
      {FINISHED_FLOOR_SLABS.map((slab) => {
        const { position, size } = aabbCenterAndSize(slab);
        return (
          <mesh
            key={slab.id}
            name={slab.id}
            position={position}
            material={materials[slab.surface]}
            receiveShadow
          >
            <boxGeometry args={size} />
          </mesh>
        );
      })}

      {/* 4. Single continuous ceremonial burgundy carpet runner (actual 1.6cm thick woven slab) */}
      <mesh
        name="ceremonial-floor-runner"
        position={[0, FLOOR_RUNNER_SPEC.baseY + FLOOR_RUNNER_SPEC.thickness / 2, runnerCenterZ]}
        material={materials.burgundyRunner}
        receiveShadow
      >
        <boxGeometry
          args={[FLOOR_RUNNER_SPEC.width, FLOOR_RUNNER_SPEC.thickness, runnerLen]}
        />
      </mesh>
      {[-FLOOR_RUNNER_SPEC.trimOffsetX, FLOOR_RUNNER_SPEC.trimOffsetX].map((tx) => (
        <mesh
          key={tx}
          position={[tx, FLOOR_RUNNER_SPEC.baseY + FLOOR_RUNNER_SPEC.trimThickness / 2, runnerCenterZ]}
          material={materials.antiqueGold}
        >
          <boxGeometry
            args={[FLOOR_RUNNER_SPEC.trimWidth, FLOOR_RUNNER_SPEC.trimThickness, runnerLen]}
          />
        </mesh>
      ))}

      {/* 5. Exact non-overlapping architectural walls (shared with collision & unit tests) */}
      <group name="museum-walls">
        {WALL_SEGMENTS.map((wall) => {
          const { position, size } = aabbCenterAndSize(wall);
          return (
            <mesh
              key={wall.id}
              name={wall.id}
              position={position}
              material={materials[wall.material]}
              castShadow={wall.castShadow}
              receiveShadow
            >
              <boxGeometry args={size} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
