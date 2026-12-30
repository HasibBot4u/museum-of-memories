import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface ArchitecturalColumnProps {
  position: [number, number, number];
  height: number;
  radiusBottom?: number;
  radiusTop?: number;
  materials: MuseumMaterialSet;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Reusable composite classical column (square plinth, torus base,
 * subtly tapered shaft, necking collar, echinus, and abacus capital).
 */
export function ArchitecturalColumn({
  position,
  height,
  radiusBottom = 0.44,
  radiusTop = 0.36,
  materials,
  castShadow = true,
  receiveShadow = true,
}: ArchitecturalColumnProps) {
  const plinthH = 0.38;
  const baseTorusR = radiusBottom * 1.12;
  const baseH = 0.22;
  const neckH = 0.14;
  const echinusH = 0.24;
  const abacusH = 0.26;
  const shaftH = Math.max(0.5, height - (plinthH + baseH + neckH + echinusH + abacusH));
  const shaftCenterY = plinthH + baseH + shaftH / 2;
  const capBaseY = plinthH + baseH + shaftH;

  return (
    <group position={position}>
      {/* Square stone plinth */}
      <mesh
        position={[0, plinthH / 2, 0]}
        material={materials.stoneTrim}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <boxGeometry args={[radiusBottom * 2.55, plinthH, radiusBottom * 2.55]} />
      </mesh>

      {/* Attic base molding */}
      <mesh
        position={[0, plinthH + baseH / 2, 0]}
        material={materials.lightMarble}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <cylinderGeometry args={[radiusBottom * 1.08, baseTorusR, baseH, 20]} />
      </mesh>

      {/* Subtle gold base fillet */}
      <mesh
        position={[0, plinthH + baseH, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.antiqueGold}
      >
        <torusGeometry args={[radiusBottom * 1.03, 0.032, 8, 20]} />
      </mesh>

      {/* Tapered stone shaft */}
      <mesh
        position={[0, shaftCenterY, 0]}
        material={materials.ivoryLimestone}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <cylinderGeometry args={[radiusTop, radiusBottom, shaftH, 20]} />
      </mesh>

      {/* Astragal necking collar */}
      <mesh
        position={[0, capBaseY + neckH / 2, 0]}
        material={materials.antiqueGold}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[radiusTop * 1.08, radiusTop * 1.08, neckH, 20]} />
      </mesh>

      {/* Flared echinus */}
      <mesh
        position={[0, capBaseY + neckH + echinusH / 2, 0]}
        material={materials.stoneTrim}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <cylinderGeometry args={[radiusTop * 1.38, radiusTop * 1.04, echinusH, 20]} />
      </mesh>

      {/* Square abacus */}
      <mesh
        position={[0, height - abacusH / 2, 0]}
        material={materials.stoneTrim}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <boxGeometry args={[radiusBottom * 2.48, abacusH, radiusBottom * 2.48]} />
      </mesh>
    </group>
  );
}
