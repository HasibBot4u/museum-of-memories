import { useEffect, useMemo } from 'react';
import { EXTERIOR_DIMS } from '../layout/museumDimensions';
import { ENTRANCE_CHEEK_CAPS, ENTRANCE_CHEEKS } from '../layout/inspectionGeometry';
import { aabbCenterAndSize } from '../layout/museumStructure';
import {
  buildExteriorStairProfile,
  createExtrudedStairGeometry,
} from '../layout/stairGeometry';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface EntranceStairsProps {
  materials: MuseumMaterialSet;
}

/**
 * Eight-step classical marble grand staircase built as ONE unified extruded
 * architectural profile — zero nested overlapping blocks, zero overrun,
 * zero duplicate side faces, meeting the portico slab flush at z=11.40m, y=1.20m.
 */
export function EntranceStairs({ materials }: EntranceStairsProps) {
  const { stairsWidth, stairsStartZ } = EXTERIOR_DIMS;

  const stairGeo = useMemo(() => {
    return createExtrudedStairGeometry(buildExteriorStairProfile(), stairsWidth);
  }, [stairsWidth]);

  useEffect(() => {
    return () => {
      stairGeo.dispose();
    };
  }, [stairGeo]);

  return (
    <group name="entrance-stairs">
      {/* Unified extruded 8-step marble stair body */}
      <mesh
        geometry={stairGeo}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      />

      {/* Flanking stone cheek walls seated strictly outside ±stairsWidth/2 */}
      {ENTRANCE_CHEEKS.map((cheek, index) => {
        const { position, size } = aabbCenterAndSize(cheek);
        const cap = aabbCenterAndSize(ENTRANCE_CHEEK_CAPS[index]);
        const newelX = Math.sign(position[0]) * (stairsWidth / 2 + 0.67);
        return (
          <group key={cheek.id}>
            {/* Solid cheek wall abutting portico edge flush at z=11.40 */}
            <mesh
              position={position}
              material={materials.warmStone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={size} />
            </mesh>
            {/* Coping cap seated cleanly on top of cheek wall */}
            <mesh
              position={cap.position}
              material={materials.stoneTrim}
              castShadow
              receiveShadow
            >
              <boxGeometry args={cap.size} />
            </mesh>

            {/* Front entry pedestal abutting front face of cheek wall at z=15.08 */}
            <group position={[newelX, 0, stairsStartZ + 0.59]}>
              <mesh
                position={[0, 0.62, 0]}
                material={materials.stoneTrim}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[1.18, 1.24, 1.18]} />
              </mesh>
              <mesh
                position={[0, 1.31, 0]}
                material={materials.lightMarble}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[1.34, 0.14, 1.34]} />
              </mesh>
              {/* Classical brass urn finial */}
              <mesh position={[0, 1.55, 0]} material={materials.antiqueGold} castShadow>
                <cylinderGeometry args={[0.14, 0.22, 0.34, 12]} />
              </mesh>
              <mesh position={[0, 1.83, 0]} material={materials.antiqueGold} castShadow>
                <sphereGeometry args={[0.24, 14, 12]} />
              </mesh>
              <mesh position={[0, 2.13, 0]} material={materials.antiqueGold}>
                <cylinderGeometry args={[0.04, 0.12, 0.2, 10]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
