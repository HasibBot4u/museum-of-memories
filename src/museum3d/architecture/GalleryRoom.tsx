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
 * Connected interior gallery details:
 * 1) First Gallery (24×16m, z: -24..-8, ceiling 6.8m)
 * 2) West Gallery Wing (14×16m, x: -26..-12, z: -8..8)
 * 3) East Gallery Wing (14×16m, x: 12..26, z: -8..8)
 * 4) North Staircase Salon details (24×14m, z: -38..-24, double-height 12.2m)
 *
 * All floors, carpet runner, and structural walls are rendered solely by MuseumFloorSystem.tsx.
 */
export function GalleryRoom({ materials }: GalleryRoomProps) {
  const floorY = ELEVATIONS.groundFloorY;
  const gCeilY = ELEVATIONS.galleryCeilingY;
  const grandCeilY = ELEVATIONS.grandCeilingY;

  const fg = FIRST_GALLERY_DIMS;
  const wg = WING_GALLERY_DIMS;
  const ns = NORTH_SALON_DIMS;

  return (
    <group name="connected-galleries">
      {/* ================= FIRST GALLERY (z: -24..-8) ================= */}
      <group name="first-gallery">
        {/* West & East Wainscot dado strips */}
        {[-1, 1].map((side) => {
          const innerX = side * (fg.maxX - WALL_THICKNESS / 2);
          const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          return (
            <WainscotStrip
              key={side}
              position={[innerX, floorY, (fg.minZ + fg.maxZ) / 2]}
              length={fg.depth - 0.7}
              rotationY={rotY}
              materials={materials}
            />
          );
        })}

        {/* Archway surround into North Staircase Salon */}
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
              length={7.6}
              rotationY={Math.PI}
              materials={materials}
            />
            <WainscotStrip
              position={[side * 7.8, floorY, fg.minZ + WALL_THICKNESS / 2]}
              length={7.6}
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
          <boxGeometry args={[fg.width - 0.7, 0.34, fg.depth - 0.7]} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((bx) => (
          <mesh key={bx} position={[bx, gCeilY - 0.24, (fg.minZ + fg.maxZ) / 2]} material={materials.stoneTrim}>
            <boxGeometry args={[0.36, 0.26, fg.depth - 0.7]} />
          </mesh>
        ))}
        {[-20, -16, -12].map((bz) => (
          <mesh key={bz} position={[0, gCeilY - 0.24, bz]} material={materials.stoneTrim}>
            <boxGeometry args={[fg.width - 0.7, 0.26, 0.36]} />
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
            {/* Physical 4mm dark marble center inlay strip seated strictly on y = 1.200m */}
            <mesh
              position={[wingCenterX, floorY + 0.002, 0]}
              material={materials.darkMarbleInlay}
              receiveShadow
            >
              <boxGeometry args={[wg.width - 2.4, 0.004, 0.22]} />
            </mesh>

            {/* Wainscot dado strips */}
            <WainscotStrip
              position={[outerX - side * (WALL_THICKNESS / 2), floorY, 0]}
              length={wg.depth - 0.7}
              rotationY={innerRotOuter}
              materials={materials}
            />
            <WainscotStrip
              position={[wingCenterX, floorY, wg.minZ + WALL_THICKNESS / 2]}
              length={wg.width - 0.7}
              materials={materials}
            />
            <WainscotStrip
              position={[wingCenterX, floorY, wg.maxZ - WALL_THICKNESS / 2]}
              length={wg.width - 0.7}
              rotationY={Math.PI}
              materials={materials}
            />

            {/* Ceiling */}
            <mesh position={[wingCenterX, gCeilY, 0]} material={materials.plasterCeiling}>
              <boxGeometry args={[wg.width - 0.7, 0.34, wg.depth - 0.7]} />
            </mesh>
            {[-4, 4].map((bz) => (
              <mesh key={bz} position={[wingCenterX, gCeilY - 0.22, bz]} material={materials.stoneTrim}>
                <boxGeometry args={[wg.width - 0.7, 0.22, 0.34]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================= NORTH STAIRCASE SALON ENCLOSURE (z: -38..-24) ================= */}
      <group name="north-salon">
        {/* West & East Wainscot dado strips */}
        {[-1, 1].map((side) => (
          <WainscotStrip
            key={side}
            position={[side * (ns.maxX - WALL_THICKNESS / 2), floorY, (ns.minZ + ns.maxZ) / 2]}
            length={ns.depth - 0.7}
            rotationY={side === -1 ? Math.PI / 2 : -Math.PI / 2}
            materials={materials}
          />
        ))}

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
          <boxGeometry args={[ns.width - 0.7, 0.36, ns.depth - 0.7]} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((bx) => (
          <mesh key={bx} position={[bx, grandCeilY - 0.28, (ns.minZ + ns.maxZ) / 2]} material={materials.stoneTrim}>
            <boxGeometry args={[0.42, 0.36, ns.depth - 0.7]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
