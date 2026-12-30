import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ArchitecturalColumn } from '../components/ArchitecturalColumn';
import { BalustradeRun } from '../components/DecorativeTrim';
import {
  ELEVATIONS,
  EXTERIOR_DIMS,
  GRAND_HALL_DIMS,
  WALL_THICKNESS,
} from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface MuseumExteriorProps {
  materials: MuseumMaterialSet;
}

function ExteriorWindowBay({
  position,
  rotationY = 0,
  height = 3.2,
  width = 1.65,
  materials,
}: {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
  width?: number;
  materials: MuseumMaterialSet;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Dark interior shadow backing */}
      <mesh position={[0, 0, -0.06]} material={materials.windowBacking}>
        <boxGeometry args={[width, height, 0.06]} />
      </mesh>
      {/* Reflective glazing pane */}
      <mesh position={[0, 0, 0.02]} material={materials.windowGlass}>
        <boxGeometry args={[width - 0.08, height - 0.08, 0.04]} />
      </mesh>
      {/* Stone surround frame */}
      <mesh position={[-(width / 2 + 0.14), 0, 0.08]} material={materials.stoneTrim}>
        <boxGeometry args={[0.28, height + 0.24, 0.24]} />
      </mesh>
      <mesh position={[width / 2 + 0.14, 0, 0.08]} material={materials.stoneTrim}>
        <boxGeometry args={[0.28, height + 0.24, 0.24]} />
      </mesh>
      <mesh position={[0, height / 2 + 0.16, 0.14]} material={materials.stoneTrim}>
        <boxGeometry args={[width + 0.72, 0.34, 0.38]} />
      </mesh>
      <mesh position={[0, -(height / 2 + 0.12), 0.12]} material={materials.stoneTrim}>
        <boxGeometry args={[width + 0.56, 0.24, 0.34]} />
      </mesh>
      {/* Subtle antique brass cross mullions */}
      <mesh position={[0, 0, 0.05]} material={materials.antiqueGold}>
        <boxGeometry args={[0.045, height - 0.08, 0.04]} />
      </mesh>
      <mesh position={[0, height * 0.14, 0.05]} material={materials.antiqueGold}>
        <boxGeometry args={[width - 0.08, 0.045, 0.04]} />
      </mesh>
    </group>
  );
}

function TopiaryPlanter({
  position,
  materials,
}: {
  position: [number, number, number];
  materials: MuseumMaterialSet;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.32, 0]} material={materials.stoneTrim} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.64, 0.96]} />
      </mesh>
      <mesh position={[0, 0.69, 0]} material={materials.lightMarble} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.1, 1.1]} />
      </mesh>
      <mesh position={[0, 0.88, 0]} material={materials.darkWalnut}>
        <cylinderGeometry args={[0.08, 0.1, 0.32, 8]} />
      </mesh>
      <mesh position={[0, 1.38, 0]} material={materials.topiaryFoliage} castShadow receiveShadow>
        <sphereGeometry args={[0.52, 12, 10]} />
      </mesh>
      <mesh position={[0, 1.96, 0]} material={materials.topiaryFoliage} castShadow>
        <sphereGeometry args={[0.28, 10, 8]} />
      </mesh>
    </group>
  );
}

/**
 * European neoclassical museum exterior envelope:
 * broad travertine forecourt & horizon lawn, 6-column grand portico,
 * pediment with carved tympanum, symmetrical facade wings with recessed
 * glazed windows, slate hipped roofs, balustrades, and flanking topiaries.
 */
export function MuseumExterior({ materials }: MuseumExteriorProps) {
  const {
    facadeFrontZ,
    porticoWidth,
    porticoDepth,
    porticoFrontZ,
    columnHeight,
    columnRadiusBottom,
    columnRadiusTop,
    doorWidth,
    doorHeight,
  } = EXTERIOR_DIMS;

  const floorY = ELEVATIONS.groundFloorY;
  const grandTopY = ELEVATIONS.grandCeilingY;
  const porticoBaseZ = facadeFrontZ + porticoDepth / 2;

  const pedimentGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const halfW = porticoWidth / 2 + 0.55;
    const peakH = 2.95;
    shape.moveTo(-halfW, 0);
    shape.lineTo(halfW, 0);
    shape.lineTo(0, peakH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: porticoDepth + 0.55,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -(porticoDepth + 0.55) / 2);
    return geo;
  }, [porticoWidth, porticoDepth]);

  const pedimentInlayGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const halfW = porticoWidth / 2 - 0.55;
    const peakH = 2.02;
    shape.moveTo(-halfW, 0.28);
    shape.lineTo(halfW, 0.28);
    shape.lineTo(0, peakH);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [porticoWidth]);

  useEffect(() => {
    return () => {
      pedimentGeo.dispose();
      pedimentInlayGeo.dispose();
    };
  }, [pedimentGeo, pedimentInlayGeo]);

  // 6 evenly spaced portico columns clear of central main entrance door
  const porticoColumnXs = [-6.25, -3.9, -1.55, 1.55, 3.9, 6.25];
  // Use wide central intercolumniation to frame the open doors cleanly
  const widePorticoXs = [-6.25, -4.15, -2.15, 2.15, 4.15, 6.25];
  void porticoColumnXs;

  return (
    <group name="museum-exterior">
      {/* Grounded landscaped lawn stretching cleanly to horizon fog */}
      <mesh
        position={[0, -0.02, -8]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.courtyardLawn}
        receiveShadow
      >
        <planeGeometry args={[220, 220]} />
      </mesh>

      {/* Travertine ceremonial forecourt plaza */}
      <mesh
        position={[0, 0.01, 20.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.forecourtTravertine}
        receiveShadow
      >
        <planeGeometry args={[62, 26]} />
      </mesh>

      {/* Central stone approach walkway runner */}
      <mesh
        position={[0, 0.025, 24.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.lightMarble}
        receiveShadow
      >
        <planeGeometry args={[10.8, 19]} />
      </mesh>

      {/* Framing topiary planters flanking the forecourt axis */}
      <TopiaryPlanter position={[-6.8, 0, 16.5]} materials={materials} />
      <TopiaryPlanter position={[6.8, 0, 16.5]} materials={materials} />
      <TopiaryPlanter position={[-6.8, 0, 22.8]} materials={materials} />
      <TopiaryPlanter position={[6.8, 0, 22.8]} materials={materials} />

      {/* Continuous dressed limestone podium / plinth raising whole palace to y=1.2 */}
      <mesh
        position={[0, floorY / 2, -15]}
        material={materials.warmStone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[52.8, floorY, 46.8]} />
      </mesh>

      {/* Extended front portico terrace podium */}
      <mesh
        position={[0, floorY / 2, porticoBaseZ]}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[porticoWidth + 0.8, floorY, porticoDepth + 0.4]} />
      </mesh>

      {/* Central double-height Grand Hall front facade wall (x: -12.35..12.35, z=8) */}
      {/* Left pier of main door */}
      <mesh
        position={[-(12.35 + doorWidth / 2) / 2, (floorY + grandTopY) / 2, facadeFrontZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[12.35 - doorWidth / 2, grandTopY - floorY, WALL_THICKNESS]} />
      </mesh>
      {/* Right pier of main door */}
      <mesh
        position={[(12.35 + doorWidth / 2) / 2, (floorY + grandTopY) / 2, facadeFrontZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[12.35 - doorWidth / 2, grandTopY - floorY, WALL_THICKNESS]} />
      </mesh>
      {/* Header wall above main door opening */}
      <mesh
        position={[0, floorY + doorHeight + (grandTopY - (floorY + doorHeight)) / 2, facadeFrontZ]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[doorWidth, grandTopY - (floorY + doorHeight), WALL_THICKNESS]} />
      </mesh>

      {/* Upper clerestory decorative windows on central pavilion */}
      {[-8.8, 8.8].map((wx) => (
        <ExteriorWindowBay
          key={wx}
          position={[wx, 4.4, facadeFrontZ + WALL_THICKNESS / 2]}
          materials={materials}
        />
      ))}
      {[-8.8, -3.5, 3.5, 8.8].map((wx) => (
        <ExteriorWindowBay
          key={`u-${wx}`}
          position={[wx, 9.2, facadeFrontZ + WALL_THICKNESS / 2]}
          height={2.4}
          width={1.45}
          materials={materials}
        />
      ))}

      {/* Grand 6-Column Classical Portico */}
      {widePorticoXs.map((cx) => (
        <ArchitecturalColumn
          key={cx}
          position={[cx, floorY, porticoFrontZ - 0.65]}
          height={columnHeight}
          radiusBottom={columnRadiusBottom}
          radiusTop={columnRadiusTop}
          materials={materials}
        />
      ))}

      {/* Portico entablature architrave & frieze */}
      <mesh
        position={[0, floorY + columnHeight + 0.58, porticoBaseZ + 0.05]}
        material={materials.stoneTrim}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[porticoWidth + 0.6, 1.16, porticoDepth + 0.4]} />
      </mesh>
      {/* Antique brass frieze trim */}
      <mesh
        position={[0, floorY + columnHeight + 0.55, porticoFrontZ + 0.28]}
        material={materials.antiqueGold}
      >
        <boxGeometry args={[porticoWidth + 0.2, 0.14, 0.06]} />
      </mesh>
      {/* Projecting cornice ledge */}
      <mesh
        position={[0, floorY + columnHeight + 1.24, porticoBaseZ + 0.1]}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[porticoWidth + 1.3, 0.28, porticoDepth + 0.9]} />
      </mesh>

      {/* Bevelled triangular classical pediment */}
      <mesh
        geometry={pedimentGeo}
        position={[0, floorY + columnHeight + 1.36, porticoBaseZ + 0.05]}
        material={materials.ivoryLimestone}
        castShadow
        receiveShadow
      />
      {/* Recessed warm-stone tympanum inset */}
      <mesh
        geometry={pedimentInlayGeo}
        position={[0, floorY + columnHeight + 1.38, porticoFrontZ + 0.42]}
        material={materials.warmStone}
      />
      {/* Subtle circular gold medallion on tympanum */}
      <mesh
        position={[0, floorY + columnHeight + 2.38, porticoFrontZ + 0.45]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.antiqueGold}
      >
        <cylinderGeometry args={[0.48, 0.48, 0.08, 24]} />
      </mesh>

      {/* Symmetrical Wing Upper Facades (flanking Grand Hall pavilion) */}
      {[-1, 1].map((side) => {
        const wingCenterX = side * 19.0;
        const wingW = 14.0;
        const wingUpperH = 3.2; // subtle balanced attic story above 6.8m wing ceiling
        return (
          <group key={side}>
            {/* Upper blind attic facade above wing gallery */}
            <mesh
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + wingUpperH / 2, facadeFrontZ]}
              material={materials.ivoryLimestone}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[wingW, wingUpperH, WALL_THICKNESS]} />
            </mesh>
            {/* Mid-belt stringcourse molding */}
            <mesh
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + 0.08, facadeFrontZ + 0.25]}
              material={materials.stoneTrim}
              castShadow
            >
              <boxGeometry args={[wingW + 0.5, 0.34, 0.46]} />
            </mesh>
            {/* Wing cornice */}
            <mesh
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + wingUpperH + 0.14, facadeFrontZ + 0.2]}
              material={materials.lightMarble}
              castShadow
            >
              <boxGeometry args={[wingW + 0.8, 0.38, 0.72]} />
            </mesh>
            {/* Wing facade recessed windows */}
            {[-4.2, 0, 4.2].map((dx) => (
              <ExteriorWindowBay
                key={dx}
                position={[wingCenterX + dx, 4.05, facadeFrontZ + WALL_THICKNESS / 2]}
                height={3.05}
                width={1.55}
                materials={materials}
              />
            ))}
            {/* Wing parapet balustrade */}
            <BalustradeRun
              start={[side * 12.6, ELEVATIONS.galleryCeilingY + wingUpperH + 0.34, facadeFrontZ + 0.1]}
              end={[side * 25.6, ELEVATIONS.galleryCeilingY + wingUpperH + 0.34, facadeFrontZ + 0.1]}
              height={0.96}
              spacing={0.55}
              materials={materials}
            />
            {/* Wing flat slate deck behind parapet */}
            <mesh
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + wingUpperH + 0.05, 0]}
              material={materials.slateRoof}
              receiveShadow
            >
              <boxGeometry args={[wingW - 0.1, 0.28, 16.2]} />
            </mesh>

            {/* Side facade pilasters along West/East outer walls */}
            {[-6, -2, 2, 6].map((pz) => (
              <mesh
                key={pz}
                position={[side * 26.42, 4.1, pz]}
                material={materials.stoneTrim}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.24, 5.8, 0.65]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Central Grand Hall exterior cornice & balustrade parapet */}
      <mesh
        position={[0, ELEVATIONS.exteriorCorniceY, -15]}
        material={materials.stoneTrim}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[GRAND_HALL_DIMS.width + 1.4, 0.54, 46.8]} />
      </mesh>
      <mesh
        position={[0, ELEVATIONS.exteriorCorniceY + 0.3, facadeFrontZ + 0.25]}
        material={materials.lightMarble}
        castShadow
      >
        <boxGeometry args={[GRAND_HALL_DIMS.width + 1.9, 0.26, 0.9]} />
      </mesh>

      {/* Low slate hipped roof crowning central pavilion (set back gracefully behind pediment) */}
      <mesh
        position={[0, ELEVATIONS.exteriorCorniceY + 1.1, -16.5]}
        material={materials.slateRoof}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[21.6, 1.5, 40.0]} />
      </mesh>
      {/* Subtle central skylight lantern box rising above roof */}
      <mesh
        position={[0, ELEVATIONS.exteriorCorniceY + 2.85, 0]}
        material={materials.stoneTrim}
        castShadow
      >
        <boxGeometry args={[9.2, 1.0, 6.2]} />
      </mesh>
      <mesh
        position={[0, ELEVATIONS.exteriorCorniceY + 3.4, 0]}
        material={materials.skylightGlass}
      >
        <boxGeometry args={[8.6, 0.14, 5.6]} />
      </mesh>

      {/* Side balustrade runs on top of Grand Hall side roof edges */}
      <BalustradeRun
        start={[-11.8, ELEVATIONS.exteriorCorniceY + 0.3, -37.5]}
        end={[-11.8, ELEVATIONS.exteriorCorniceY + 0.3, 7.8]}
        height={0.96}
        spacing={0.85}
        materials={materials}
      />
      <BalustradeRun
        start={[11.8, ELEVATIONS.exteriorCorniceY + 0.3, -37.5]}
        end={[11.8, ELEVATIONS.exteriorCorniceY + 0.3, 7.8]}
        height={0.96}
        spacing={0.85}
        materials={materials}
      />
    </group>
  );
}
