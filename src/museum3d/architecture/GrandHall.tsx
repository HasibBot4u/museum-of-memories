import { ArchitecturalColumn } from '../components/ArchitecturalColumn';
import {
  BalustradeRun,
  PortalSurround,
  WainscotStrip,
} from '../components/DecorativeTrim';
import {
  ELEVATIONS,
  EXTERIOR_DIMS,
  GRAND_HALL_DIMS,
  WALL_THICKNESS,
} from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface GrandHallProps {
  materials: MuseumMaterialSet;
}

/**
 * Multi-tier classical antique-brass chandelier suspended from the Grand Hall skylight.
 */
function GrandChandelier({
  position,
  materials,
}: {
  position: [number, number, number];
  materials: MuseumMaterialSet;
}) {
  const lowerAngles = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  const upperAngles = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2);

  return (
    <group position={position}>
      {/* Suspension rod up to ceiling */}
      <mesh position={[0, 1.85, 0]} material={materials.antiqueGold}>
        <cylinderGeometry args={[0.045, 0.045, 3.7, 10]} />
      </mesh>
      {/* Central ornate finial stem */}
      <mesh position={[0, 0.1, 0]} material={materials.antiqueGold}>
        <cylinderGeometry args={[0.24, 0.16, 1.35, 14]} />
      </mesh>
      <mesh position={[0, -0.68, 0]} material={materials.antiqueGold}>
        <sphereGeometry args={[0.22, 14, 12]} />
      </mesh>

      {/* Lower brass ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} material={materials.antiqueGold}>
        <torusGeometry args={[1.45, 0.065, 10, 32]} />
      </mesh>
      {lowerAngles.map((a, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(a) * 1.45, -0.02, Math.sin(a) * 1.45]}
          material={materials.chandelierBulb}
        >
          <sphereGeometry args={[0.1, 10, 8]} />
        </mesh>
      ))}

      {/* Upper brass ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.48, 0]} material={materials.antiqueGold}>
        <torusGeometry args={[0.88, 0.05, 10, 24]} />
      </mesh>
      {upperAngles.map((a, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(a) * 0.88, 0.64, Math.sin(a) * 0.88]}
          material={materials.chandelierBulb}
        >
          <sphereGeometry args={[0.085, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Subtle, static 1.72m human-scale architectural reference marker.
 * Strictly static (no animation, no character rig, no Story/Free mode).
 */
function StaticScaleMarker({
  position,
  materials,
}: {
  position: [number, number, number];
  materials: MuseumMaterialSet;
}) {
  return (
    <group name="static-human-scale-marker" position={position}>
      {/* Low circular base disc */}
      <mesh position={[0, 0.02, 0]} material={materials.scaleMarker}>
        <cylinderGeometry args={[0.26, 0.28, 0.04, 16]} />
      </mesh>
      {/* Tapered silhouette torso/legs */}
      <mesh position={[0, 0.72, 0]} material={materials.scaleMarker}>
        <cylinderGeometry args={[0.14, 0.2, 1.36, 12]} />
      </mesh>
      {/* Head reference (crown ≈ 1.72m) */}
      <mesh position={[0, 1.56, 0]} material={materials.scaleMarker}>
        <sphereGeometry args={[0.135, 12, 10]} />
      </mesh>
    </group>
  );
}

/**
 * Double-height classical Grand Hall (24 × 16m, 11m ceiling clearance).
 * Connects South (Main Entrance), North (First Gallery), West & East Wings.
 */
export function GrandHall({ materials }: GrandHallProps) {
  const {
    minX,
    maxX,
    minZ,
    maxZ,
    width,
    depth,
    floorY,
    ceilingY,
    northArchWidth,
    northArchHeight,
    sidePortalWidth,
    sidePortalHeight,
    mezzanineDepth,
  } = GRAND_HALL_DIMS;

  const wallH = ceilingY - floorY;
  const wallMidY = floorY + wallH / 2;
  const upperY = ELEVATIONS.upperFloorY;

  return (
    <group name="grand-hall">
      {/* Veined cream marble floor */}
      <mesh
        position={[0, floorY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.lightMarble}
        receiveShadow
      >
        <planeGeometry args={[width, depth]} />
      </mesh>

      {/* Dark marble perimeter border inlay (polygonOffset prevents z-fighting) */}
      <mesh
        position={[0, floorY + 0.004, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.darkMarbleInlay}
        receiveShadow
      >
        <ringGeometry args={[4.4, 4.9, 48]} />
      </mesh>
      {/* Ceremonial burgundy carpet runner along main North-South axis */}
      <mesh
        position={[0, floorY + 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.burgundyRunner}
        receiveShadow
      >
        <planeGeometry args={[3.4, depth + 0.12]} />
      </mesh>
      {/* Brass runner edge trims */}
      {[-1.76, 1.76].map((tx) => (
        <mesh
          key={tx}
          position={[tx, floorY + 0.011, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.antiqueGold}
        >
          <planeGeometry args={[0.09, depth + 0.12]} />
        </mesh>
      ))}

      {/* North Dividing Wall (z = -8) with centered archway into First Gallery */}
      <mesh
        position={[-(maxX + northArchWidth / 2) / 2, wallMidY, minZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[maxX - northArchWidth / 2 + 0.35, wallH, WALL_THICKNESS]} />
      </mesh>
      <mesh
        position={[(maxX + northArchWidth / 2) / 2, wallMidY, minZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[maxX - northArchWidth / 2 + 0.35, wallH, WALL_THICKNESS]} />
      </mesh>
      <mesh
        position={[0, floorY + northArchHeight + (ceilingY - (floorY + northArchHeight)) / 2, minZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[northArchWidth, ceilingY - (floorY + northArchHeight), WALL_THICKNESS]} />
      </mesh>
      <PortalSurround
        position={[0, floorY + northArchHeight - 0.2, minZ]}
        width={northArchWidth}
        depth={WALL_THICKNESS}
        materials={materials}
      />
      {/* Upper north wall architectural pilasters breaking up the double-height expanse */}
      {[-8.4, -3.9, 3.9, 8.4].map((px) => (
        <mesh
          key={`np-${px}`}
          position={[px, floorY + 7.9, minZ + WALL_THICKNESS / 2 + 0.09]}
          material={materials.stoneTrim}
        >
          <boxGeometry args={[0.52, 4.9, 0.18]} />
        </mesh>
      ))}
      <mesh
        position={[0, floorY + 5.75, minZ + WALL_THICKNESS / 2 + 0.08]}
        material={materials.antiqueGold}
      >
        <boxGeometry args={[width - 1.2, 0.08, 0.1]} />
      </mesh>

      {/* West & East Dividing Walls (x = ±12) with portals to Gallery Wings */}
      {[-1, 1].map((side) => {
        const wx = side * maxX;
        const innerRot = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        const innerX = side * (maxX - WALL_THICKNESS / 2);
        return (
          <group key={side}>
            {/* South segment */}
            <mesh
              position={[wx, wallMidY, (maxZ + sidePortalWidth / 2) / 2]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[WALL_THICKNESS, wallH, maxZ - sidePortalWidth / 2 + 0.35]} />
            </mesh>
            {/* North segment */}
            <mesh
              position={[wx, wallMidY, (minZ - sidePortalWidth / 2) / 2]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[WALL_THICKNESS, wallH, Math.abs(minZ) - sidePortalWidth / 2 + 0.35]} />
            </mesh>
            {/* Header lintel */}
            <mesh
              position={[wx, floorY + sidePortalHeight + (ceilingY - (floorY + sidePortalHeight)) / 2, 0]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[WALL_THICKNESS, ceilingY - (floorY + sidePortalHeight), sidePortalWidth]} />
            </mesh>
            <PortalSurround
              position={[wx, floorY + sidePortalHeight - 0.2, 0]}
              width={sidePortalWidth}
              depth={WALL_THICKNESS}
              rotationY={Math.PI / 2}
              materials={materials}
            />

            {/* Wainscot dado along West/East wall flanking portal */}
            <WainscotStrip
              position={[innerX, floorY, 5.2]}
              length={5.0}
              rotationY={innerRot}
              materials={materials}
            />
            <WainscotStrip
              position={[innerX, floorY, -5.2]}
              length={5.0}
              rotationY={innerRot}
              materials={materials}
            />

            {/* Grand corner & flanking classical columns supporting mezzanine */}
            {[-5.6, 5.6].map((cz) => (
              <ArchitecturalColumn
                key={cz}
                position={[side * (maxX - mezzanineDepth - 0.2), floorY, cz]}
                height={upperY - floorY}
                radiusBottom={0.34}
                radiusTop={0.28}
                materials={materials}
                castShadow={false}
              />
            ))}

            {/* Upper mezzanine balcony shelf */}
            <mesh
              position={[side * (maxX - mezzanineDepth / 2), upperY - 0.18, 0]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[mezzanineDepth, 0.36, depth - 0.7]} />
            </mesh>
            <BalustradeRun
              start={[side * (maxX - mezzanineDepth + 0.12), upperY, -depth / 2 + 0.5]}
              end={[side * (maxX - mezzanineDepth + 0.12), upperY, depth / 2 - 0.5]}
              height={1.02}
              spacing={0.48}
              materials={materials}
            />
          </group>
        );
      })}

      {/* Interior wainscot along South wall flanking main entrance */}
      <WainscotStrip
        position={[-(maxX + EXTERIOR_DIMS.doorWidth / 2) / 2, floorY, maxZ - WALL_THICKNESS / 2]}
        length={maxX - EXTERIOR_DIMS.doorWidth / 2 - 0.35}
        rotationY={Math.PI}
        materials={materials}
      />
      <WainscotStrip
        position={[(maxX + EXTERIOR_DIMS.doorWidth / 2) / 2, floorY, maxZ - WALL_THICKNESS / 2]}
        length={maxX - EXTERIOR_DIMS.doorWidth / 2 - 0.35}
        rotationY={Math.PI}
        materials={materials}
      />

      {/* Interior wainscot along North wall flanking First Gallery archway */}
      <WainscotStrip
        position={[-(maxX + northArchWidth / 2) / 2, floorY, minZ + WALL_THICKNESS / 2]}
        length={maxX - northArchWidth / 2 - 0.35}
        materials={materials}
      />
      <WainscotStrip
        position={[(maxX + northArchWidth / 2) / 2, floorY, minZ + WALL_THICKNESS / 2]}
        length={maxX - northArchWidth / 2 - 0.35}
        materials={materials}
      />

      {/* Upper North & South perimeter cornice molding inside Grand Hall */}
      <mesh position={[0, ceilingY - 0.35, minZ + 0.5]} material={materials.stoneTrim}>
        <boxGeometry args={[width, 0.7, 0.6]} />
      </mesh>
      <mesh position={[0, ceilingY - 0.35, maxZ - 0.5]} material={materials.stoneTrim}>
        <boxGeometry args={[width, 0.7, 0.6]} />
      </mesh>
      <mesh position={[minX + 0.5, ceilingY - 0.35, 0]} material={materials.stoneTrim}>
        <boxGeometry args={[0.6, 0.7, depth]} />
      </mesh>
      <mesh position={[maxX - 0.5, ceilingY - 0.35, 0]} material={materials.stoneTrim}>
        <boxGeometry args={[0.6, 0.7, depth]} />
      </mesh>

      {/* Coffered Grand Hall ceiling with bright central skylight well */}
      <mesh position={[0, ceilingY, -5.6]} material={materials.plasterCeiling}>
        <boxGeometry args={[width, 0.36, 4.8]} />
      </mesh>
      <mesh position={[0, ceilingY, 5.6]} material={materials.plasterCeiling}>
        <boxGeometry args={[width, 0.36, 4.8]} />
      </mesh>
      <mesh position={[-8.2, ceilingY, 0]} material={materials.plasterCeiling}>
        <boxGeometry args={[7.6, 0.36, 6.4]} />
      </mesh>
      <mesh position={[8.2, ceilingY, 0]} material={materials.plasterCeiling}>
        <boxGeometry args={[7.6, 0.36, 6.4]} />
      </mesh>

      {/* Structural ceiling coffer ribs */}
      {[-8.8, -4.4, 4.4, 8.8].map((bx) => (
        <mesh key={bx} position={[bx, ceilingY - 0.28, 0]} material={materials.stoneTrim}>
          <boxGeometry args={[0.42, 0.36, depth - 0.7]} />
        </mesh>
      ))}
      {[-3.2, 3.2].map((bz) => (
        <mesh key={bz} position={[0, ceilingY - 0.28, bz]} material={materials.stoneTrim}>
          <boxGeometry args={[width - 0.7, 0.36, 0.42]} />
        </mesh>
      ))}

      {/* Central diffused skylight ceiling lantern */}
      <mesh position={[0, ceilingY + 0.45, 0]} material={materials.skylightGlass}>
        <boxGeometry args={[8.8, 0.14, 6.4]} />
      </mesh>
      {/* Brass skylight grid bars */}
      {[-2.2, 0, 2.2].map((sx) => (
        <mesh key={sx} position={[sx, ceilingY + 0.34, 0]} material={materials.antiqueGold}>
          <boxGeometry args={[0.09, 0.12, 6.4]} />
        </mesh>
      ))}
      {[-1.6, 0, 1.6].map((sz) => (
        <mesh key={sz} position={[0, ceilingY + 0.34, sz]} material={materials.antiqueGold}>
          <boxGeometry args={[8.8, 0.12, 0.09]} />
        </mesh>
      ))}

      {/* Hero multi-tier antique-brass chandelier */}
      <GrandChandelier position={[0, 8.75, 0]} materials={materials} />

      {/* Subtle static 1.72m human-scale marker offset neatly from central axis */}
      <StaticScaleMarker position={[2.65, floorY, 2.2]} materials={materials} />
    </group>
  );
}
