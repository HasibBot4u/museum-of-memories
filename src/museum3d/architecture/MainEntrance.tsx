import { ELEVATIONS, EXTERIOR_DIMS, WALL_THICKNESS } from '../layout/museumDimensions';
import { ENTRANCE_THRESHOLD, entranceDoorLeaf } from '../layout/inspectionGeometry';
import { aabbCenterAndSize } from '../layout/museumStructure';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface MainEntranceProps {
  materials: MuseumMaterialSet;
}

/**
 * Fixed-open neoclassical main entrance double doors (78° inward into Grand Hall)
 * framed with limestone architraves, brass push bars, kickplates, and fanlight transom.
 */
export function MainEntrance({ materials }: MainEntranceProps) {
  const { doorWidth, doorHeight, doorLeafHeight, doorJambWidth: jambWidth, facadeFrontZ } =
    EXTERIOR_DIMS;
  const floorY = ELEVATIONS.groundFloorY;
  const sill = aabbCenterAndSize(ENTRANCE_THRESHOLD);
  const transomBaseY = floorY + doorLeafHeight;
  const transomHeight = doorHeight - doorLeafHeight;

  return (
    <group name="main-entrance" position={[0, 0, facadeFrontZ]}>
      {/* Threshold marble sill */}
      <mesh
        position={[0, sill.position[1], 0]}
        material={materials.darkMarbleInlay}
        receiveShadow
      >
        <boxGeometry args={sill.size} />
      </mesh>

      {/* Outer carved jambs */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (doorWidth / 2 + jambWidth / 2), floorY + doorHeight / 2, 0]}
          material={materials.stoneTrim}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[jambWidth, doorHeight, WALL_THICKNESS + 0.28]} />
        </mesh>
      ))}

      {/* Inner walnut frame stops */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (doorWidth / 2 - 0.03), floorY + doorLeafHeight / 2, -0.02]}
          material={materials.darkWalnut}
        >
          <boxGeometry args={[0.08, doorLeafHeight, 0.28]} />
        </mesh>
      ))}

      {/* Lintel entablature */}
      <mesh
        position={[0, floorY + doorHeight + 0.22, 0]}
        material={materials.stoneTrim}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[doorWidth + jambWidth * 2 + 0.56, 0.44, WALL_THICKNESS + 0.4]} />
      </mesh>
      <mesh
        position={[0, floorY + doorHeight + 0.49, 0]}
        material={materials.antiqueGold}
      >
        <boxGeometry args={[doorWidth + jambWidth * 2 + 0.72, 0.08, WALL_THICKNESS + 0.46]} />
      </mesh>

      {/* Transom bar dividing open doorway from glazed upper fanlight */}
      <mesh
        position={[0, transomBaseY + 0.08, 0]}
        material={materials.darkWalnut}
        castShadow
      >
        <boxGeometry args={[doorWidth, 0.16, 0.26]} />
      </mesh>

      {/* Glazed upper fanlight transom */}
      <mesh
        position={[0, transomBaseY + 0.16 + (transomHeight - 0.16) / 2, 0]}
        material={materials.windowGlass}
      >
        <boxGeometry args={[doorWidth - 0.1, transomHeight - 0.18, 0.06]} />
      </mesh>

      {/* Vertical brass transom mullions */}
      {[-1.35, -0.45, 0.45, 1.35].map((mx) => (
        <mesh
          key={mx}
          position={[mx, transomBaseY + 0.16 + (transomHeight - 0.16) / 2, 0]}
          material={materials.antiqueGold}
        >
          <boxGeometry args={[0.055, transomHeight - 0.14, 0.12]} />
        </mesh>
      ))}

      {/* Two fixed-open dark walnut double doors swung inward 78 degrees */}
      {[-1, 1].map((side) => {
        const { hingeX, hingeZ, angle, offsetX: leafOffsetX, width: leafWidth, thickness: leafThickness } = entranceDoorLeaf(side);

        return (
          <group
            key={side}
            position={[hingeX, floorY, hingeZ - facadeFrontZ]}
            rotation={[0, angle, 0]}
          >
            {/* Primary solid walnut door slab */}
            <mesh
              position={[leafOffsetX, doorLeafHeight / 2, 0]}
              material={materials.darkWalnut}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[leafWidth, doorLeafHeight, leafThickness]} />
            </mesh>

            {/* Recessed decorative molding panels (front & back faces) */}
            {[0.95, 2.25, 3.35].map((py, idx) => (
              <group key={idx}>
                <mesh
                  position={[leafOffsetX, py, leafThickness / 2 + 0.015]}
                  material={materials.antiqueGold}
                >
                  <boxGeometry args={[leafWidth - 0.42, 0.04, 0.02]} />
                </mesh>
                <mesh
                  position={[leafOffsetX, py, -(leafThickness / 2 + 0.015)]}
                  material={materials.antiqueGold}
                >
                  <boxGeometry args={[leafWidth - 0.42, 0.04, 0.02]} />
                </mesh>
              </group>
            ))}

            {/* Antique brass kickplate */}
            <mesh
              position={[leafOffsetX, 0.22, leafThickness / 2 + 0.008]}
              material={materials.antiqueGold}
            >
              <boxGeometry args={[leafWidth - 0.1, 0.34, 0.018]} />
            </mesh>
            <mesh
              position={[leafOffsetX, 0.22, -(leafThickness / 2 + 0.008)]}
              material={materials.antiqueGold}
            >
              <boxGeometry args={[leafWidth - 0.1, 0.34, 0.018]} />
            </mesh>

            {/* Vertical brass pull bar on meeting stile */}
            {[-1, 1].map((face) => (
              <mesh
                key={face}
                position={[
                  side === -1 ? leafWidth - 0.24 : -(leafWidth - 0.24),
                  1.36,
                  face * (leafThickness / 2 + 0.075),
                ]}
                material={materials.antiqueGold}
              >
                <cylinderGeometry args={[0.026, 0.026, 0.72, 10]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}
