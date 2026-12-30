import { PortalSurround, WainscotStrip } from '../components/DecorativeTrim';
import {
  ELEVATIONS,
  FIRST_GALLERY_DIMS,
  NORTH_SALON_DIMS,
  WALL_THICKNESS,
  WING_GALLERY_DIMS,
} from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface GalleryRoomProps {
  materials: MuseumMaterialSet;
}

/**
 * Connected interior galleries:
 * 1) First Gallery (24×16m, z: -24..-8, ceiling 6.8m)
 * 2) West Gallery Wing (14×16m, x: -26..-12, z: -8..8)
 * 3) East Gallery Wing (14×16m, x: 12..26, z: -8..8)
 * 4) North Staircase Salon enclosure (24×14m, z: -38..-24, double-height 12.2m)
 */
export function GalleryRoom({ materials }: GalleryRoomProps) {
  const floorY = ELEVATIONS.groundFloorY;
  const gCeilY = ELEVATIONS.galleryCeilingY;
  const gWallH = gCeilY - floorY;
  const gMidY = floorY + gWallH / 2;

  const grandCeilY = ELEVATIONS.grandCeilingY;
  const tallWallH = grandCeilY - floorY;
  const tallMidY = floorY + tallWallH / 2;

  const fg = FIRST_GALLERY_DIMS;
  const wg = WING_GALLERY_DIMS;
  const ns = NORTH_SALON_DIMS;

  return (
    <group name="connected-galleries">
      {/* ================= FIRST GALLERY (z: -24..-8) ================= */}
      <group name="first-gallery">
        {/* Floor */}
        <mesh
          position={[0, floorY, (fg.minZ + fg.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.lightMarble}
          receiveShadow
        >
          <planeGeometry args={[fg.width, fg.depth]} />
        </mesh>
        {/* Central burgundy runner continuing sightline from Grand Hall */}
        <mesh
          position={[0, floorY + 0.008, (fg.minZ + fg.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.burgundyRunner}
          receiveShadow
        >
          <planeGeometry args={[3.4, fg.depth + 0.16]} />
        </mesh>
        {[-1.76, 1.76].map((tx) => (
          <mesh
            key={tx}
            position={[tx, floorY + 0.011, (fg.minZ + fg.maxZ) / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.antiqueGold}
          >
            <planeGeometry args={[0.09, fg.depth + 0.16]} />
          </mesh>
        ))}

        {/* West & East Outer Walls (rising double-height to blend into central exterior mass) */}
        {[-1, 1].map((side) => {
          const wx = side * fg.maxX;
          const innerX = side * (fg.maxX - WALL_THICKNESS / 2);
          const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          return (
            <group key={side}>
              <mesh
                position={[wx, tallMidY, (fg.minZ + fg.maxZ) / 2]}
                material={materials.ivoryLimestone}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[WALL_THICKNESS, tallWallH, fg.depth + WALL_THICKNESS]} />
              </mesh>
              <WainscotStrip
                position={[innerX, floorY, (fg.minZ + fg.maxZ) / 2]}
                length={fg.depth - 0.6}
                rotationY={rotY}
                materials={materials}
              />
            </group>
          );
        })}

        {/* North Wall (z = -24) with centered archway into North Staircase Salon */}
        <mesh
          position={[-(fg.maxX + fg.northArchWidth / 2) / 2, tallMidY, fg.minZ]}
          material={materials.ivoryLimestone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[fg.maxX - fg.northArchWidth / 2 + 0.35, tallWallH, WALL_THICKNESS]} />
        </mesh>
        <mesh
          position={[(fg.maxX + fg.northArchWidth / 2) / 2, tallMidY, fg.minZ]}
          material={materials.ivoryLimestone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[fg.maxX - fg.northArchWidth / 2 + 0.35, tallWallH, WALL_THICKNESS]} />
        </mesh>
        <mesh
          position={[0, floorY + fg.northArchHeight + (grandCeilY - (floorY + fg.northArchHeight)) / 2, fg.minZ]}
          material={materials.ivoryLimestone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[fg.northArchWidth, grandCeilY - (floorY + fg.northArchHeight), WALL_THICKNESS]} />
        </mesh>
        <PortalSurround
          position={[0, floorY + fg.northArchHeight - 0.2, fg.minZ]}
          width={fg.northArchWidth}
          depth={WALL_THICKNESS}
          materials={materials}
        />

        {/* South & North Wainscot flanks */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <WainscotStrip
              position={[side * 7.8, floorY, fg.maxZ - WALL_THICKNESS / 2]}
              length={8.0}
              rotationY={Math.PI}
              materials={materials}
            />
            <WainscotStrip
              position={[side * 7.8, floorY, fg.minZ + WALL_THICKNESS / 2]}
              length={8.0}
              materials={materials}
            />
          </group>
        ))}

        {/* Coffered First Gallery ceiling */}
        <mesh
          position={[0, gCeilY, (fg.minZ + fg.maxZ) / 2]}
          material={materials.plasterCeiling}
          receiveShadow
        >
          <boxGeometry args={[fg.width, 0.34, fg.depth]} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((bx) => (
          <mesh key={bx} position={[bx, gCeilY - 0.24, (fg.minZ + fg.maxZ) / 2]} material={materials.stoneTrim}>
            <boxGeometry args={[0.36, 0.26, fg.depth - 0.4]} />
          </mesh>
        ))}
        {[-20, -16, -12].map((bz) => (
          <mesh key={bz} position={[0, gCeilY - 0.24, bz]} material={materials.stoneTrim}>
            <boxGeometry args={[fg.width - 0.4, 0.26, 0.36]} />
          </mesh>
        ))}
      </group>

      {/* ================= WEST & EAST GALLERY WINGS ================= */}
      {[-1, 1].map((side) => {
        const wingCenterX = side * 19.0;
        const outerX = side * 26.0;
        const innerRotOuter = side === -1 ? Math.PI / 2 : -Math.PI / 2;

        return (
          <group key={side} name={side === -1 ? 'west-wing' : 'east-wing'}>
            {/* Floor */}
            <mesh
              position={[wingCenterX, floorY, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={materials.lightMarble}
              receiveShadow
            >
              <planeGeometry args={[wg.width, wg.depth]} />
            </mesh>
            {/* Subtle dark marble center inlay strip */}
            <mesh
              position={[wingCenterX, floorY + 0.005, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={materials.darkMarbleInlay}
              receiveShadow
            >
              <planeGeometry args={[wg.width - 2.4, 0.22]} />
            </mesh>

            {/* Outer end wall */}
            <mesh
              position={[outerX, gMidY, 0]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[WALL_THICKNESS, gWallH, wg.depth + WALL_THICKNESS]} />
            </mesh>
            {/* North wall */}
            <mesh
              position={[wingCenterX, gMidY, wg.minZ]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[wg.width + WALL_THICKNESS, gWallH, WALL_THICKNESS]} />
            </mesh>
            {/* South facade wall */}
            <mesh
              position={[wingCenterX, gMidY, wg.maxZ]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[wg.width + WALL_THICKNESS, gWallH, WALL_THICKNESS]} />
            </mesh>

            {/* Wainscot dado strips */}
            <WainscotStrip
              position={[outerX - side * (WALL_THICKNESS / 2), floorY, 0]}
              length={wg.depth - 0.6}
              rotationY={innerRotOuter}
              materials={materials}
            />
            <WainscotStrip
              position={[wingCenterX, floorY, wg.minZ + WALL_THICKNESS / 2]}
              length={wg.width - 0.6}
              materials={materials}
            />
            <WainscotStrip
              position={[wingCenterX, floorY, wg.maxZ - WALL_THICKNESS / 2]}
              length={wg.width - 0.6}
              rotationY={Math.PI}
              materials={materials}
            />

            {/* Ceiling */}
            <mesh position={[wingCenterX, gCeilY, 0]} material={materials.plasterCeiling}>
              <boxGeometry args={[wg.width, 0.34, wg.depth]} />
            </mesh>
            {[-4, 4].map((bz) => (
              <mesh key={bz} position={[wingCenterX, gCeilY - 0.22, bz]} material={materials.stoneTrim}>
                <boxGeometry args={[wg.width - 0.4, 0.22, 0.34]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================= NORTH STAIRCASE SALON ENCLOSURE (z: -38..-24) ================= */}
      <group name="north-salon">
        {/* Floor */}
        <mesh
          position={[0, floorY, (ns.minZ + ns.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.lightMarble}
          receiveShadow
        >
          <planeGeometry args={[ns.width, ns.depth]} />
        </mesh>
        {/* Runner leading up to lower stair flight with seamless brass edge trims */}
        <mesh
          position={[0, floorY + 0.008, -25.18]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.burgundyRunner}
          receiveShadow
        >
          <planeGeometry args={[3.4, 2.6]} />
        </mesh>
        {[-1.76, 1.76].map((tx) => (
          <mesh
            key={`ns-trim-${tx}`}
            position={[tx, floorY + 0.011, -25.18]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.antiqueGold}
          >
            <planeGeometry args={[0.09, 2.6]} />
          </mesh>
        ))}

        {/* West & East Outer Walls (double-height 12.2m) */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh
              position={[side * ns.maxX, tallMidY, (ns.minZ + ns.maxZ) / 2]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[WALL_THICKNESS, tallWallH, ns.depth + WALL_THICKNESS]} />
            </mesh>
            <WainscotStrip
              position={[side * (ns.maxX - WALL_THICKNESS / 2), floorY, (ns.minZ + ns.maxZ) / 2]}
              length={ns.depth - 0.6}
              rotationY={side === -1 ? Math.PI / 2 : -Math.PI / 2}
              materials={materials}
            />
          </group>
        ))}

        {/* Rear North Exterior Wall (z = -38) */}
        <mesh
          position={[0, tallMidY, ns.minZ]}
          material={materials.ivoryLimestone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[ns.width + WALL_THICKNESS, tallWallH, WALL_THICKNESS]} />
        </mesh>
        {/* Rear tall ornamental recessed window arch framing the staircase mid-landing */}
        <mesh
          position={[0, 7.6, ns.minZ + WALL_THICKNESS / 2 + 0.04]}
          material={materials.skylightGlass}
        >
          <boxGeometry args={[6.2, 5.2, 0.08]} />
        </mesh>
        {[-2.0, 0, 2.0].map((mx) => (
          <mesh key={mx} position={[mx, 7.6, ns.minZ + WALL_THICKNESS / 2 + 0.1]} material={materials.antiqueGold}>
            <boxGeometry args={[0.09, 5.2, 0.12]} />
          </mesh>
        ))}
        <mesh position={[0, 7.6, ns.minZ + WALL_THICKNESS / 2 + 0.1]} material={materials.antiqueGold}>
          <boxGeometry args={[6.2, 0.09, 0.12]} />
        </mesh>

        {/* Double-height coffered North Salon ceiling */}
        <mesh
          position={[0, grandCeilY, (ns.minZ + ns.maxZ) / 2]}
          material={materials.plasterCeiling}
        >
          <boxGeometry args={[ns.width, 0.36, ns.depth]} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((bx) => (
          <mesh key={bx} position={[bx, grandCeilY - 0.28, (ns.minZ + ns.maxZ) / 2]} material={materials.stoneTrim}>
            <boxGeometry args={[0.42, 0.36, ns.depth - 0.5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
