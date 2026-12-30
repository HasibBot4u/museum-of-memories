import { BalustradeRun } from '../components/DecorativeTrim';
import {
  ELEVATIONS,
  NORTH_SALON_DIMS,
  STAIRCASE_DIMS,
} from '../layout/museumDimensions';
import type { MuseumMaterialSet } from '../materials/museumMaterials';

interface InternalStaircaseProps {
  materials: MuseumMaterialSet;
}

/**
 * Monumental bifurcated palace staircase inside the double-height North Salon.
 *
 * Physically connected elevations:
 * - Lower central flight: 16 steps × 0.175m = 2.80m (y: 1.20 -> 4.00, z: -26.40 -> -31.84)
 * - Broad mid-landing: y = 4.00, z: -37.20..-31.84, x: -6.80..+6.80
 * - Twin upper return flights: 16 steps × 0.175m = 2.80m (y: 4.00 -> 6.80, z: -31.84 -> -26.72)
 * - Upper mezzanine balcony landings: y = 6.80 connecting smoothly to North Salon walls
 */
export function InternalStaircase({ materials }: InternalStaircaseProps) {
  const s = STAIRCASE_DIMS;
  const floorY = ELEVATIONS.groundFloorY;
  const upperY = ELEVATIONS.upperFloorY;
  const midLandingDepth = s.midLandingMaxZ - s.midLandingMinZ;
  const midLandingCenterZ = (s.midLandingMaxZ + s.midLandingMinZ) / 2;
  const lowerEndZ = s.startZ - s.lowerStepCount * s.lowerTread; // -31.84
  const upperEndZ = lowerEndZ + s.upperStepCount * s.upperTread; // -26.72

  return (
    <group name="internal-staircase">
      {/* 1. Lower Central Flight (16 solid marble steps climbing Northward -Z) */}
      {Array.from({ length: s.lowerStepCount }, (_, i) => {
        const topY = floorY + (i + 1) * s.riser;
        const height = topY - floorY;
        const frontZ = s.startZ - i * s.lowerTread;
        const depth = (s.lowerStepCount - i) * s.lowerTread + 0.04;
        const centerZ = frontZ - depth / 2;

        return (
          <group key={`lower-${i}`}>
            <mesh
              position={[0, floorY + height / 2, centerZ]}
              material={materials.lightMarble}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[s.lowerWidth, height, depth]} />
            </mesh>
            {/* Central burgundy stair runner segment */}
            <mesh
              position={[0, topY + 0.008, frontZ - s.lowerTread / 2]}
              material={materials.burgundyRunner}
              receiveShadow
            >
              <boxGeometry args={[2.5, 0.016, s.lowerTread + 0.02]} />
            </mesh>
          </group>
        );
      })}

      {/* Sloped balustrades flanking lower central flight */}
      {[-1, 1].map((side) => {
        const bx = side * (s.lowerWidth / 2 - 0.14);
        return (
          <group key={`lower-bal-${side}`}>
            <BalustradeRun
              start={[bx, floorY + s.riser, s.startZ - 0.15]}
              end={[bx, s.midLandingY, lowerEndZ + 0.1]}
              height={0.98}
              spacing={0.44}
              materials={materials}
            />
            {/* Bottom newel pedestal with brass orb finial */}
            <group position={[bx, floorY, s.startZ + 0.18]}>
              <mesh position={[0, 0.54, 0]} material={materials.stoneTrim} castShadow>
                <boxGeometry args={[0.42, 1.08, 0.42]} />
              </mesh>
              <mesh position={[0, 1.18, 0]} material={materials.antiqueGold}>
                <sphereGeometry args={[0.14, 12, 10]} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* 2. Broad Mid-Landing Platform (y = 4.00m) */}
      <mesh
        position={[0, s.midLandingY - 0.22, midLandingCenterZ]}
        material={materials.lightMarble}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[s.midLandingHalfWidth * 2, 0.44, midLandingDepth]} />
      </mesh>
      {/* Supporting square piers underneath mid-landing with grounded plinth bases */}
      {[-5.2, -2.6, 2.6, 5.2].map((px) => (
        <group key={px}>
          <mesh
            position={[px, floorY + 0.09, midLandingCenterZ - 1.2]}
            material={materials.stoneTrim}
            receiveShadow
          >
            <boxGeometry args={[0.92, 0.18, 0.92]} />
          </mesh>
          <mesh
            position={[px, floorY + (s.midLandingY - floorY - 0.44) / 2, midLandingCenterZ - 1.2]}
            material={materials.warmStone}
            receiveShadow
          >
            <boxGeometry args={[0.72, s.midLandingY - floorY - 0.44, 0.72]} />
          </mesh>
        </group>
      ))}
      {/* Rear decorative balustrade along mid-landing edge overlooking ground floor north flanks */}
      {[-1, 1].map((side) => (
        <BalustradeRun
          key={`mid-front-${side}`}
          start={[side * 2.25, s.midLandingY, s.midLandingMaxZ - 0.14]}
          end={[side * (s.upperFlightCenterOffsetX - s.upperFlightWidth / 2 - 0.08), s.midLandingY, s.midLandingMaxZ - 0.14]}
          height={0.98}
          spacing={0.4}
          materials={materials}
        />
      ))}

      {/* 3. Twin Symmetrical Upper Return Flights (climbing Southward +Z from y=4.00 -> 6.80) */}
      {[-1, 1].map((side) => {
        const fx = side * s.upperFlightCenterOffsetX;
        const innerEdgeX = side * (s.upperFlightCenterOffsetX - s.upperFlightWidth / 2 + 0.12);
        const outerEdgeX = side * (s.upperFlightCenterOffsetX + s.upperFlightWidth / 2 - 0.12);

        return (
          <group key={`upper-flight-${side}`}>
            {/* Solid structural abutment joining upper flight foot into mid-landing */}
            <mesh
              position={[fx, s.midLandingY - 0.34, lowerEndZ - 0.18]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[s.upperFlightWidth + 0.24, 0.68, 0.88]} />
            </mesh>
            {/* Outer corner support pier grounding upper flight transition */}
            <mesh
              position={[fx, floorY + (s.midLandingY - floorY - 0.44) / 2, lowerEndZ - 0.25]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[0.68, s.midLandingY - floorY - 0.44, 0.68]} />
            </mesh>
            <mesh
              position={[fx, floorY + 0.09, lowerEndZ - 0.25]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <boxGeometry args={[0.88, 0.18, 0.88]} />
            </mesh>

            {Array.from({ length: s.upperStepCount }, (_, i) => {
              const topY = s.midLandingY + (i + 1) * s.riser;
              const thickness = 0.42;
              const stepFrontZ = lowerEndZ + i * s.upperTread;
              return (
                <group key={i}>
                  <mesh
                    position={[fx, topY - thickness / 2, stepFrontZ + s.upperTread / 2]}
                    material={materials.lightMarble}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[s.upperFlightWidth, thickness, s.upperTread + 0.04]} />
                  </mesh>
                  <mesh
                    position={[fx, topY + 0.008, stepFrontZ + s.upperTread / 2]}
                    material={materials.burgundyRunner}
                  >
                    <boxGeometry args={[1.28, 0.016, s.upperTread + 0.02]} />
                  </mesh>
                </group>
              );
            })}

            {/* Structural diagonal stone stringer beam seated flush into mid-landing and upper balcony */}
            <mesh
              position={[
                fx,
                (s.midLandingY + upperY) / 2 - 0.42,
                (lowerEndZ + upperEndZ) / 2 - 0.08,
              ]}
              rotation={[
                -Math.atan2(upperY - s.midLandingY, upperEndZ - lowerEndZ),
                0,
                0,
              ]}
              material={materials.warmStone}
              receiveShadow
            >
              <boxGeometry args={[s.upperFlightWidth + 0.18, 0.54, 6.25]} />
            </mesh>

            {/* Inner & outer sloped balustrades */}
            <BalustradeRun
              start={[innerEdgeX, s.midLandingY + s.riser, lowerEndZ + 0.1]}
              end={[innerEdgeX, upperY, upperEndZ - 0.1]}
              height={0.98}
              spacing={0.44}
              materials={materials}
            />
            <BalustradeRun
              start={[outerEdgeX, s.midLandingY + s.riser, lowerEndZ + 0.1]}
              end={[outerEdgeX, upperY, upperEndZ - 0.1]}
              height={0.98}
              spacing={0.44}
              materials={materials}
            />

            {/* Upper mezzanine landing deck connecting cleanly to upper salon floor gallery */}
            <mesh
              position={[side * 8.15, upperY - 0.22, -25.6]}
              material={materials.lightMarble}
              receiveShadow
            >
              <boxGeometry args={[7.4, 0.44, 2.5]} />
            </mesh>
            {/* Balcony railing facing south over North Salon entry (clear of stair arrival x=±4.5..6.8) */}
            <BalustradeRun
              start={[side * 6.9, upperY, -26.74]}
              end={[side * (NORTH_SALON_DIMS.maxX - 0.6), upperY, -26.74]}
              height={1.0}
              spacing={0.48}
              materials={materials}
            />
            {/* Support column tucked neatly beneath outer upper landing edge */}
            <mesh
              position={[side * 9.6, floorY + (upperY - floorY - 0.44) / 2, -26.55]}
              material={materials.stoneTrim}
              receiveShadow
            >
              <cylinderGeometry args={[0.24, 0.28, upperY - floorY - 0.44, 14]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
