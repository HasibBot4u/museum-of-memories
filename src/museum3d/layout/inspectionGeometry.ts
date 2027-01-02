import type { Vec3Tuple } from './museumCoordinates';
import { ELEVATIONS, EXTERIOR_DIMS, FIRST_GALLERY_DIMS, FRAME_DIMS, GRAND_HALL_DIMS, NORTH_SALON_DIMS, STAIRCASE_DIMS, WALL_THICKNESS, WING_GALLERY_DIMS } from './museumDimensions';
import { aabbCenterAndSize, type Aabb3 } from './museumStructure';
import { buildExteriorStairTreads, buildLowerStairTreads, buildUpperStairTreads, upperStairSoffitY } from './stairGeometry';
import { GROUND_FLOOR_SLOT_LAYOUT } from './groundFloorLayout';

export interface CollisionPlane {
  readonly normal: Vec3Tuple;
  readonly offset: number; // Interior is dot(normal, point) <= offset; the normal has unit length.
}

export interface InspectionSolid extends Aabb3 {
  readonly planes?: readonly CollisionPlane[];
}

export function boxAt(id: string, x: number, y: number, z: number, width: number, height: number, depth: number): Aabb3 {
  return { id, minX: x - width / 2, maxX: x + width / 2, minY: y - height / 2, maxY: y + height / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
}

const e = EXTERIOR_DIMS;
const s = STAIRCASE_DIMS;
const floorY = ELEVATIONS.groundFloorY;
export const PORTICO_COLUMN_XS = [-6.25, -4.15, -2.15, 2.15, 4.15, 6.25] as const;
export const TOPIARY_PLANTER_POSITIONS: readonly [number, number, number][] = [
  [-6.8, 0, 16.5], [6.8, 0, 16.5], [-6.8, 0, 22.8], [6.8, 0, 22.8],
];
export const INTERIOR_COLUMN_POSITIONS = [-1, 1].flatMap((side) =>
  [-5.6, 5.6].map((z) => [side * (GRAND_HALL_DIMS.maxX - GRAND_HALL_DIMS.mezzanineDepth - 0.2), z] as const)
);

export const ENTRANCE_CHEEKS = [-1, 1].map((side) => boxAt(
  `entrance-cheek:${side}`, side * (e.stairsWidth + e.stairCheekWidth) / 2,
  e.stairCheekHeight / 2, (e.stairsStartZ + e.porticoFrontZ) / 2,
  e.stairCheekWidth, e.stairCheekHeight, e.stairsStepCount * e.stairsTread,
));
export const ENTRANCE_CHEEK_CAPS = ENTRANCE_CHEEKS.map((cheek) => {
  const side = Math.sign(cheek.minX);
  return boxAt(`cheek-cap:${side}`, (cheek.minX + cheek.maxX) / 2 + side * 0.07,
    cheek.maxY + 0.05, (cheek.minZ + cheek.maxZ) / 2, e.stairCheekWidth + 0.14, 0.1, cheek.maxZ - cheek.minZ + 0.04);
});

export const ENTRANCE_THRESHOLD = boxAt('entrance-threshold', 0, floorY + e.thresholdThickness / 2, e.facadeFrontZ,
  e.doorWidth + 0.8, e.thresholdThickness, WALL_THICKNESS + 0.42);

export const PORTICO_STRUCTURE = [
  boxAt('portico-entablature', 0, floorY + e.columnHeight + 0.58, e.facadeFrontZ + e.porticoDepth / 2 + 0.05,
    e.porticoWidth + 0.6, 1.16, e.porticoDepth + 0.4),
  boxAt('portico-cornice', 0, floorY + e.columnHeight + 1.24, e.facadeFrontZ + e.porticoDepth / 2 + 0.1,
    e.porticoWidth + 1.3, 0.28, e.porticoDepth + 0.9),
] as const;

export const CENTRAL_ROOF_STRUCTURE = [
  boxAt('central-roof-cornice', 0, ELEVATIONS.exteriorCorniceY, -15, GRAND_HALL_DIMS.width + 1.4, 0.54, 46.8),
  boxAt('central-roof-deck', 0, ELEVATIONS.exteriorCorniceY + 1.1, -16.5, 21.6, 1.5, 40),
  boxAt('central-roof-lantern', 0, ELEVATIONS.exteriorCorniceY + 2.85, 0, 9.2, 1, 6.2),
  boxAt('central-roof-glazing', 0, ELEVATIONS.exteriorCorniceY + 3.4, 0, 8.6, 0.14, 5.6),
] as const;

export function entranceDoorLeaf(side: number) {
  const width = e.doorWidth / 2 - e.doorLeafInset;
  return {
    hingeX: side * width, hingeZ: e.facadeFrontZ + e.doorHingeZOffset,
    angle: -side * e.doorOpenAngleRad, offsetX: -side * width / 2, width,
    height: e.doorLeafHeight, thickness: e.doorLeafThickness,
  };
}

export function portalPieces(width: number, depth: number, openingHeight: number) {
  const jambWidth = 0.34;
  return [
    boxAt('left-jamb', -(width + jambWidth) / 2, -openingHeight / 2, 0, jambWidth, openingHeight, depth + 0.18),
    boxAt('right-jamb', (width + jambWidth) / 2, -openingHeight / 2, 0, jambWidth, openingHeight, depth + 0.18),
    boxAt('lintel', 0, 0.22, 0, width + jambWidth * 2 + 0.32, 0.44, depth + 0.26),
    boxAt('frieze', 0, 0.48, 0, width + jambWidth * 2 + 0.44, 0.08, depth + 0.32),
    boxAt('keystone', 0, 0.22, 0, 0.56, 0.64, depth + 0.38),
  ];
}

export const MID_LANDING_PIER_XS = [-5.2, -2.6, 2.6, 5.2] as const;
export const MID_LANDING_PIER_Z = (s.midLandingMaxZ + s.midLandingMinZ) / 2 - 1.2;
export const UPPER_LANDING_SUPPORT_Z = -26.25;
export const FORECOURT_WALKWAY = boxAt('forecourt-walkway-runner', 0, 0.0125, 24.29, 10.8, 0.025, 18.42);
export const PORTICO_PEDIMENT = {
  halfWidth: e.porticoWidth / 2 + 0.55,
  height: 2.95,
  depth: e.porticoDepth + 0.55,
  baseY: floorY + e.columnHeight + 1.36,
  centerZ: e.facadeFrontZ + e.porticoDepth / 2 + 0.05,
  bevelThickness: 0.08,
  bevelSize: 0.06,
};

interface StairRail {
  id: string;
  start: readonly [number, number, number];
  end: readonly [number, number, number];
  height: number;
  spacing: number;
}

export const STAIR_RAILS = [-1, 1].flatMap<StairRail>((side) => {
  const lowerX = side * (s.lowerWidth / 2 - 0.14);
  const upperEnd = s.midLandingMaxZ + s.upperStepCount * s.upperTread;
  return [
    { id: `lower:${side}`, start: [lowerX, floorY + s.riser, s.startZ - 0.16],
      end: [lowerX, s.midLandingY, s.midLandingMaxZ + 0.08], height: 0.98, spacing: 0.44 },
    { id: `mid:${side}`, start: [side * 2.25, s.midLandingY, s.midLandingMaxZ - 0.14],
      end: [side * (s.upperFlightCenterOffsetX - s.upperFlightWidth / 2 - 0.08), s.midLandingY, s.midLandingMaxZ - 0.14], height: 0.98, spacing: 0.42 },
    ...[-1, 1].map<StairRail>((edge) => {
      const x = side * (s.upperFlightCenterOffsetX + edge * (s.upperFlightWidth / 2 - 0.12));
      return { id: `upper:${side}:${edge}`, start: [x, s.midLandingY + s.riser, s.midLandingMaxZ + 0.1],
        end: [x, ELEVATIONS.upperFloorY, upperEnd - 0.1], height: 0.98, spacing: 0.44 };
    }),
    { id: `landing:${side}`, start: [side * 6.95, ELEVATIONS.upperFloorY, upperEnd + 0.14],
      end: [side * (NORTH_SALON_DIMS.maxX - 0.6), ELEVATIONS.upperFloorY, upperEnd + 0.14], height: 1, spacing: 0.48 },
  ];
});

export function boxPlanes(box: Aabb3): CollisionPlane[] {
  return [
    { normal: { x: -1, y: 0, z: 0 }, offset: -box.minX }, { normal: { x: 1, y: 0, z: 0 }, offset: box.maxX },
    { normal: { x: 0, y: -1, z: 0 }, offset: -box.minY }, { normal: { x: 0, y: 1, z: 0 }, offset: box.maxY },
    { normal: { x: 0, y: 0, z: -1 }, offset: -box.minZ }, { normal: { x: 0, y: 0, z: 1 }, offset: box.maxZ },
  ];
}

function placedBox(box: Aabb3, x: number, y: number, z: number, angle = 0): InspectionSolid {
  const { position: [px, py, pz], size: [w, h, d] } = aabbCenterAndSize(box);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const bounds = boxAt(box.id, x + c * px + s * pz, y + py, z - s * px + c * pz,
    Math.abs(c) * w + Math.abs(s) * d, h, Math.abs(s) * w + Math.abs(c) * d);
  if (angle === 0) return bounds;
  return {
    ...bounds,
    planes: boxPlanes(box).map(({ normal: n, offset }) => {
      const normal = { x: c * n.x + s * n.z, y: n.y, z: -s * n.x + c * n.z };
      return { normal, offset: offset + normal.x * x + normal.y * y + normal.z * z };
    }),
  };
}

function stairRailSolid({ id, start, end, height }: (typeof STAIR_RAILS)[number]): InspectionSolid {
  const [x0, y0, z0] = start;
  const [x1, y1, z1] = end;
  const box = boxAt(`stair-rail:${id}`, (x0 + x1) / 2, (y0 + y1 + height) / 2, (z0 + z1) / 2,
    Math.abs(x1 - x0) + (x0 === x1 ? 0.26 : 0.12), Math.abs(y1 - y0) + height + 0.18,
    Math.abs(z1 - z0) + (z0 === z1 ? 0.26 : 0.12));
  if (z0 === z1) return box;
  const slope = (y1 - y0) / (z1 - z0);
  const length = Math.hypot(1, slope);
  const base = y0 - slope * z0;
  return { ...box, planes: boxPlanes(box).map((plane, index) => {
    if (index === 2) return { normal: { x: 0, y: -1 / length, z: slope / length }, offset: (-base + 0.08) / length };
    if (index === 3) return { normal: { x: 0, y: 1 / length, z: -slope / length }, offset: (base + height + 0.04) / length };
    return plane;
  }) };
}

function porticoPedimentSolid(): InspectionSolid {
  const p = PORTICO_PEDIMENT;
  const slope = p.height / p.halfWidth;
  const length = Math.hypot(slope, 1);
  const box = boxAt('portico-pediment', 0, p.baseY + p.height / 2, p.centerZ,
    (p.halfWidth + p.bevelSize * 6) * 2, p.height + p.bevelSize * 6, p.depth + p.bevelThickness * 2);
  return { ...box, planes: [...boxPlanes(box), ...[-1, 1].map((side) => ({
    normal: { x: side * slope / length, y: 1 / length, z: 0 }, offset: (p.baseY + p.height) / length + p.bevelSize,
  })), { normal: { x: 0, y: -1, z: 0 }, offset: -p.baseY + p.bevelSize }] };
}

export const INSPECTION_STAIRS: readonly InspectionSolid[] = [
  ...buildExteriorStairTreads().map((t) => boxAt(`entry-tread:${t.index}`, 0, t.topY / 2, (t.frontZ + t.backZ) / 2,
    e.stairsWidth, t.topY, e.stairsTread)),
  ...buildLowerStairTreads().map((t) => boxAt(`lower-tread:${t.index}`, 0, (floorY + t.topY) / 2, (t.frontZ + t.backZ) / 2,
    s.lowerWidth, t.topY - floorY, s.lowerTread)),
  ...[-1, 1].flatMap((side) => buildUpperStairTreads().map((t) => {
    const base = upperStairSoffitY(t.frontZ);
    const box = boxAt(`upper-tread:${side}:${t.index}`, side * s.upperFlightCenterOffsetX, (base + t.topY) / 2,
      (t.frontZ + t.backZ) / 2, s.upperFlightWidth, t.topY - base, s.upperTread);
    // Slice the actual carriage at every riser; the sloping plane leaves clearance UNDER each return.
    const slope = (upperStairSoffitY(t.backZ) - base) / (t.backZ - t.frontZ);
    const length = Math.hypot(1, slope);
    return { ...box, planes: boxPlanes(box).map((plane, index) => index === 2 ? {
      normal: { x: 0, y: -1 / length, z: slope / length }, offset: (slope * t.frontZ - base) / length,
    } : plane) };
  })),
];

const g = GRAND_HALL_DIMS;
const f = FIRST_GALLERY_DIMS;
const n = NORTH_SALON_DIMS;
const w = WING_GALLERY_DIMS;
export const FIRST_GALLERY_PORTAL = { id: 'first-gallery-north', x: 0, z: f.minZ, angle: 0, width: f.northArchWidth, height: f.northArchHeight - 0.2 };
export const INSPECTION_PORTALS = [
  { id: 'grand-hall-north', x: 0, z: g.minZ, angle: 0, width: g.northArchWidth, height: g.northArchHeight - 0.2 },
  FIRST_GALLERY_PORTAL,
  ...[-1, 1].map((side) => ({ id: `wing:${side}`, x: side * g.maxX, z: 0, angle: Math.PI / 2,
    width: g.sidePortalWidth, height: g.sidePortalHeight - 0.2 })),
];

/** Rendered solid projections. Intentionally seated trim may overlap its backing wall. */
export const INSPECTION_PROJECTIONS: readonly InspectionSolid[] = [
  ...ENTRANCE_CHEEKS, ...ENTRANCE_CHEEK_CAPS, ENTRANCE_THRESHOLD, ...PORTICO_STRUCTURE, ...CENTRAL_ROOF_STRUCTURE,
  porticoPedimentSolid(), ...STAIR_RAILS.map(stairRailSolid),
  boxAt('entrance-fanlight', 0, floorY + (e.doorHeight + e.doorLeafHeight) / 2, e.facadeFrontZ,
    e.doorWidth, e.doorHeight - e.doorLeafHeight, 0.26),
  ...TOPIARY_PLANTER_POSITIONS.flatMap(([x, y, z], index) => [
    boxAt(`planter:${index}`, x, y + 0.37, z, 1.1, 0.74, 1.1),
    boxAt(`topiary:${index}`, x, y + 1.54, z, 1.04, 1.4, 1.04),
  ]),
  ...[-1, 1].flatMap((side) => {
    const door = entranceDoorLeaf(side);
    const root = side * (e.doorWidth / 2 + e.doorJambWidth / 2);
    const upperX = side * s.upperFlightCenterOffsetX;
    const midBottom = s.midLandingY - s.midLandingThickness;
    const upperBottom = ELEVATIONS.upperFloorY - s.upperLandingThickness;
    return [
      boxAt(`door-jamb:${side}`, root, floorY + e.doorHeight / 2, e.facadeFrontZ, e.doorJambWidth, e.doorHeight, WALL_THICKNESS + 0.28),
      placedBox(boxAt(`door-leaf:${side}`, door.offsetX, door.height / 2, 0, door.width, door.height, door.thickness), door.hingeX, floorY, door.hingeZ, door.angle),
      boxAt(`entry-newel:${side}`, side * (e.stairsWidth / 2 + 0.67), 0.69, e.stairsStartZ + 0.59, 1.34, 1.38, 1.34),
      boxAt(`hall-balcony:${side}`, side * (g.maxX - g.mezzanineDepth / 2), ELEVATIONS.upperFloorY - 0.18, 0,
        g.mezzanineDepth, 0.36, g.depth - 0.7),
      boxAt(`hall-balcony-rail:${side}`, side * (g.maxX - g.mezzanineDepth + 0.12), ELEVATIONS.upperFloorY + 0.51,
        0, 0.26, 1.02, g.depth - 1),
      boxAt(`stair-corner-pier:${side}`, upperX, (floorY + midBottom) / 2, s.midLandingMaxZ - 0.42, 0.68, midBottom - floorY, 0.68),
      boxAt(`lower-stair-newel:${side}`, side * (s.lowerWidth / 2 - 0.14), floorY + 0.66, s.startZ + 0.21, 0.42, 1.32, 0.42),
      boxAt(`stair-upper-support:${side}`, side * 9.6, (floorY + upperBottom) / 2, UPPER_LANDING_SUPPORT_Z, 0.56, upperBottom - floorY, 0.56),
      boxAt(`stair-upper-foot:${side}`, side * 9.6, floorY + 0.09, UPPER_LANDING_SUPPORT_Z, 0.72, 0.18, 0.72),
      boxAt(`stair-corner-foot:${side}`, upperX, floorY + 0.09, s.midLandingMaxZ - 0.42, 0.88, 0.18, 0.88),
      boxAt(`wing-ceiling:${side}`, side * (w.eastMinX + w.eastMaxX) / 2, w.ceilingY, 0, w.width - 0.7, 0.34, w.depth - 0.7),
      boxAt(`wing-roof:${side}`, side * 19, w.ceilingY + 3.06, -0.35, w.width - 0.7, 0.28, 15.6),
    ];
  }),
  ...PORTICO_COLUMN_XS.map((x) => boxAt(`portico-column:${x}`, x, floorY + e.columnHeight / 2, e.porticoFrontZ - 0.65,
    e.columnRadiusBottom * 2.55, e.columnHeight, e.columnRadiusBottom * 2.55)),
  ...INTERIOR_COLUMN_POSITIONS.map(([x, z]) => boxAt(`hall-column:${x}:${z}`, x, (floorY + ELEVATIONS.upperFloorY) / 2,
    z, 0.34 * 2.55, ELEVATIONS.upperFloorY - floorY, 0.34 * 2.55)),
  ...MID_LANDING_PIER_XS.map((x) => boxAt(`stair-mid-support:${x}`, x,
    (floorY + s.midLandingY - s.midLandingThickness) / 2, MID_LANDING_PIER_Z, 0.72, s.midLandingY - s.midLandingThickness - floorY, 0.72)),
  ...MID_LANDING_PIER_XS.map((x) => boxAt(`stair-mid-foot:${x}`, x, floorY + 0.09, MID_LANDING_PIER_Z, 0.92, 0.18, 0.92)),
  ...INSPECTION_PORTALS.flatMap((portal) => portalPieces(portal.width, WALL_THICKNESS, portal.height).map((box) =>
    placedBox({ ...box, id: `${portal.id}:${box.id}` }, portal.x, floorY + portal.height, portal.z, portal.angle))),
  boxAt('first-gallery-ceiling', 0, f.ceilingY, (f.minZ + f.maxZ) / 2, f.width - 0.7, 0.34, f.depth - 0.7),
  boxAt('north-salon-ceiling', 0, n.ceilingY, (n.minZ + n.maxZ) / 2, n.width - 0.7, 0.36, n.depth - 0.7),
  ...[-1, 1].flatMap((side) => [
    boxAt(`hall-ceiling-z:${side}`, 0, g.ceilingY, side * 5.6, g.width, 0.36, 4.8),
    boxAt(`hall-ceiling-x:${side}`, side * 8.2, g.ceilingY, 0, 7.6, 0.36, 6.4),
  ]),
  boxAt('hall-skylight', 0, g.ceilingY + 0.45, 0, 8.8, 0.14, 6.4),
  boxAt('hall-chandelier', 0, 8.6, 0, 3.1, 1.4, 3.1),
  boxAt('hall-chandelier-rod', 0, 10.6, 0, 0.09, 3.7, 0.09),
  boxAt('hall-scale-marker', 2.65, floorY + 0.85, 2.2, 0.56, 1.7, 0.56),
  ...GROUND_FLOOR_SLOT_LAYOUT.map(({ slotId, position: p, normal: n }) => boxAt(`frame:${slotId}`,
    p.x + n.x * 0.0125, p.y, p.z + n.z * 0.0125,
    n.x ? 0.135 : FRAME_DIMS.outerWidth, FRAME_DIMS.outerHeight, n.z ? 0.135 : FRAME_DIMS.outerWidth)),
];
