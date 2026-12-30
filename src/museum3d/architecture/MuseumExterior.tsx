import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PORTICO_COLUMN_XS } from '../camera/cameraCollision';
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
  unitBoxGeo,
}: {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
  width?: number;
  materials: MuseumMaterialSet;
  unitBoxGeo: THREE.BoxGeometry;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Dark interior shadow backing */}
      <mesh
        geometry={unitBoxGeo}
        position={[0, 0, -0.06]}
        scale={[width, height, 0.06]}
        material={materials.windowBacking}
      />
      {/* Reflective glazing pane */}
      <mesh
        geometry={unitBoxGeo}
        position={[0, 0, 0.02]}
        scale={[width - 0.08, height - 0.08, 0.04]}
        material={materials.windowGlass}
      />
      {/* Stone surround frame */}
      <mesh
        geometry={unitBoxGeo}
        position={[-(width / 2 + 0.14), 0, 0.08]}
        scale={[0.28, height + 0.24, 0.24]}
        material={materials.stoneTrim}
      />
      <mesh
        geometry={unitBoxGeo}
        position={[width / 2 + 0.14, 0, 0.08]}
        scale={[0.28, height + 0.24, 0.24]}
        material={materials.stoneTrim}
      />
      <mesh
        geometry={unitBoxGeo}
        position={[0, height / 2 + 0.16, 0.14]}
        scale={[width + 0.72, 0.34, 0.38]}
        material={materials.stoneTrim}
      />
      <mesh
        geometry={unitBoxGeo}
        position={[0, -(height / 2 + 0.12), 0.12]}
        scale={[width + 0.56, 0.24, 0.34]}
        material={materials.stoneTrim}
      />
      {/* Subtle antique brass cross mullions */}
      <mesh
        geometry={unitBoxGeo}
        position={[0, 0, 0.05]}
        scale={[0.045, height - 0.08, 0.04]}
        material={materials.antiqueGold}
      />
      <mesh
        geometry={unitBoxGeo}
        position={[0, height * 0.14, 0.05]}
        scale={[width - 0.08, 0.045, 0.04]}
        material={materials.antiqueGold}
      />
    </group>
  );
}

function TopiaryPlanter({
  position,
  materials,
  unitBoxGeo,
}: {
  position: [number, number, number];
  materials: MuseumMaterialSet;
  unitBoxGeo: THREE.BoxGeometry;
}) {
  return (
    <group position={position}>
      <mesh
        geometry={unitBoxGeo}
        position={[0, 0.32, 0]}
        scale={[0.96, 0.64, 0.96]}
        material={materials.stoneTrim}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={unitBoxGeo}
        position={[0, 0.69, 0]}
        scale={[1.1, 0.1, 1.1]}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      />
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
 * European neoclassical museum exterior envelope details:
 * 6-column grand portico, pediment with carved tympanum, recessed glazed windows,
 * slate hipped roofs, cornices, balustrades, pilasters, and flanking topiaries.
 *
 * All structural ground planes, foundation podiums, finished marble floors,
 * and solid exterior walls are rendered solely by MuseumFloorSystem.tsx.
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
  } = EXTERIOR_DIMS;

  const floorY = ELEVATIONS.groundFloorY;
  const porticoBaseZ = facadeFrontZ + porticoDepth / 2;

  const unitBoxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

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
      unitBoxGeo.dispose();
      pedimentGeo.dispose();
      pedimentInlayGeo.dispose();
    };
  }, [unitBoxGeo, pedimentGeo, pedimentInlayGeo]);

  return (
    <group name="museum-exterior">
      {/* Framing topiary planters flanking the forecourt axis */}
      <TopiaryPlanter position={[-6.8, 0, 16.5]} materials={materials} unitBoxGeo={unitBoxGeo} />
      <TopiaryPlanter position={[6.8, 0, 16.5]} materials={materials} unitBoxGeo={unitBoxGeo} />
      <TopiaryPlanter position={[-6.8, 0, 22.8]} materials={materials} unitBoxGeo={unitBoxGeo} />
      <TopiaryPlanter position={[6.8, 0, 22.8]} materials={materials} unitBoxGeo={unitBoxGeo} />

      {/* Upper clerestory decorative windows on central pavilion */}
      {[-8.8, 8.8].map((wx) => (
        <ExteriorWindowBay
          key={wx}
          position={[wx, 4.4, facadeFrontZ + WALL_THICKNESS / 2]}
          materials={materials}
          unitBoxGeo={unitBoxGeo}
        />
      ))}
      {[-8.8, -3.5, 3.5, 8.8].map((wx) => (
        <ExteriorWindowBay
          key={`u-${wx}`}
          position={[wx, 9.2, facadeFrontZ + WALL_THICKNESS / 2]}
          height={2.4}
          width={1.45}
          materials={materials}
          unitBoxGeo={unitBoxGeo}
        />
      ))}

      {/* Grand 6-Column Classical Portico (positions shared with cameraCollision.ts) */}
      {PORTICO_COLUMN_XS.map((cx) => (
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

      {/* Symmetrical Wing Upper Facade Trim (wing south walls themselves are single continuous walls in WALL_SEGMENTS) */}
      {[-1, 1].map((side) => {
        const wingCenterX = side * 19.0;
        const wingW = 14.0;
        const wingUpperH = 3.2; // balanced attic story up to y = 10.0m
        return (
          <group key={side}>
            {/* Mid-belt stringcourse molding */}
            <mesh
              geometry={unitBoxGeo}
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + 0.08, facadeFrontZ + 0.42]}
              scale={[wingW + 0.35, 0.34, 0.26]}
              material={materials.stoneTrim}
              castShadow
            />
            {/* Wing cornice */}
            <mesh
              geometry={unitBoxGeo}
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + wingUpperH + 0.14, facadeFrontZ + 0.2]}
              scale={[wingW + 0.8, 0.38, 0.72]}
              material={materials.lightMarble}
              castShadow
            />
            {/* Wing facade recessed windows */}
            {[-4.2, 0, 4.2].map((dx) => (
              <ExteriorWindowBay
                key={dx}
                position={[wingCenterX + dx, 4.05, facadeFrontZ + WALL_THICKNESS / 2]}
                height={3.05}
                width={1.55}
                materials={materials}
                unitBoxGeo={unitBoxGeo}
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
              geometry={unitBoxGeo}
              position={[wingCenterX, ELEVATIONS.galleryCeilingY + wingUpperH - 0.14, -0.35]}
              scale={[wingW - 0.7, 0.28, 15.6]}
              material={materials.slateRoof}
              receiveShadow
            />

            {/* Side facade pilasters along West/East outer walls */}
            {[-6, -2, 2, 6].map((pz) => (
              <mesh
                key={pz}
                geometry={unitBoxGeo}
                position={[side * 26.47, 4.0, pz]}
                scale={[0.24, 5.6, 0.65]}
                material={materials.stoneTrim}
                receiveShadow
              />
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
