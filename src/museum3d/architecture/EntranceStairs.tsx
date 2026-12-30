import { ELEVATIONS, EXTERIOR_DIMS } from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface EntranceStairsProps {
  materials: MuseumMaterialSet;
}

/**
 * Eight-step classical marble grand staircase connecting exterior ground (y=0)
 * flush to the front portico terrace (y=1.20m, z=11.40m).
 */
export function EntranceStairs({ materials }: EntranceStairsProps) {
  const { stairsStepCount, stairsRiser, stairsTread, stairsWidth, stairsStartZ } =
    EXTERIOR_DIMS;

  const cheekWidth = 0.92;
  const runLength = stairsStepCount * stairsTread;
  const cheekCenterZ = stairsStartZ - runLength / 2;

  return (
    <group name="entrance-stairs">
      {Array.from({ length: stairsStepCount }, (_, i) => {
        const stepHeight = (i + 1) * stairsRiser;
        const frontZ = stairsStartZ - i * stairsTread;
        const depth = runLength - i * stairsTread + 0.08;
        const centerZ = frontZ - depth / 2;

        return (
          <group key={i}>
            {/* Solid marble step block seated down to y=0 */}
            <mesh
              position={[0, stepHeight / 2, centerZ]}
              material={materials.lightMarble}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[stairsWidth, stepHeight, depth]} />
            </mesh>
            {/* Subtle bullnose tread lip */}
            <mesh
              position={[0, stepHeight - 0.02, frontZ + 0.02]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <boxGeometry args={[stairsWidth + 0.06, 0.045, 0.08]} />
            </mesh>
          </group>
        );
      })}

      {/* Flanking stone cheek walls & pedestals */}
      {[-1, 1].map((side) => {
        const x = side * (stairsWidth / 2 + cheekWidth / 2);
        return (
          <group key={side}>
            {/* Lower cheek wall stepped cleanly */}
            <mesh
              position={[x, ELEVATIONS.groundFloorY / 2 + 0.12, cheekCenterZ]}
              material={materials.warmStone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[cheekWidth, ELEVATIONS.groundFloorY + 0.24, runLength + 0.36]} />
            </mesh>
            {/* Upper coping cap */}
            <mesh
              position={[x, ELEVATIONS.groundFloorY + 0.27, cheekCenterZ]}
              material={materials.stoneTrim}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[cheekWidth + 0.16, 0.1, runLength + 0.5]} />
            </mesh>

            {/* Front entry pedestal + brass urn finial */}
            <group position={[x, 0, stairsStartZ + 0.22]}>
              <mesh
                position={[0, 0.62, 0]}
                material={materials.stoneTrim}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[1.18, 1.24, 1.18]} />
              </mesh>
              <mesh
                position={[0, 1.3, 0]}
                material={materials.lightMarble}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[1.34, 0.14, 1.34]} />
              </mesh>
              {/* Classical stone lantern urn */}
              <mesh
                position={[0, 1.54, 0]}
                material={materials.antiqueGold}
                castShadow
              >
                <cylinderGeometry args={[0.14, 0.22, 0.34, 12]} />
              </mesh>
              <mesh
                position={[0, 1.82, 0]}
                material={materials.antiqueGold}
                castShadow
              >
                <sphereGeometry args={[0.24, 14, 12]} />
              </mesh>
              <mesh position={[0, 2.12, 0]} material={materials.antiqueGold}>
                <cylinderGeometry args={[0.04, 0.12, 0.2, 10]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
