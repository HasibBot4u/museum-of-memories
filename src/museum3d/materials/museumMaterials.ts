import * as THREE from 'three';
import { MUSEUM_PALETTE } from './palette';

export interface MuseumMaterialSet {
  // Architectural stone & marble
  ivoryLimestone: THREE.MeshStandardMaterial;
  warmStone: THREE.MeshStandardMaterial;
  stoneTrim: THREE.MeshStandardMaterial;
  lightMarble: THREE.MeshStandardMaterial;
  darkMarbleInlay: THREE.MeshStandardMaterial;
  burgundyRunner: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  plasterCeiling: THREE.MeshStandardMaterial;
  cofferRecess: THREE.MeshStandardMaterial;

  // Metals & wood
  antiqueGold: THREE.MeshStandardMaterial;
  darkWalnut: THREE.MeshStandardMaterial;
  frameWalnut: THREE.MeshStandardMaterial;
  linenInset: THREE.MeshStandardMaterial;

  // Glazing, exterior & utility
  windowGlass: THREE.MeshPhysicalMaterial;
  windowBacking: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshStandardMaterial;
  chandelierBulb: THREE.MeshStandardMaterial;
  forecourtTravertine: THREE.MeshStandardMaterial;
  courtyardLawn: THREE.MeshStandardMaterial;
  topiaryFoliage: THREE.MeshStandardMaterial;
  scaleMarker: THREE.MeshStandardMaterial;

  dispose: () => void;
}

function seededNoise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(4, Math.max(1, anisotropy));
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.needsUpdate = true;
  return texture;
}

function createMarbleTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(104729);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Base cream marble slab tone
  cctx.fillStyle = MUSEUM_PALETTE.lightMarble;
  cctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#404040'; // smooth honed marble (~0.25 roughness)
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle tile-to-tile tonal variation (2x2 slab grid)
  const tile = size / 2;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const shade = (gx + gy) % 2 === 0 ? 'rgba(232,223,207,0.22)' : 'rgba(255,252,245,0.26)';
      cctx.fillStyle = shade;
      cctx.fillRect(gx * tile, gy * tile, tile, tile);

      const rShade = (gx + gy) % 2 === 0 ? 'rgb(58,58,58)' : 'rgb(70,70,70)';
      rctx.fillStyle = rShade;
      rctx.fillRect(gx * tile, gy * tile, tile, tile);
    }
  }

  // Organic diagonal marble veins
  for (let v = 0; v < 26; v++) {
    const startX = rand() * size;
    const startY = rand() * size;
    const alpha = 0.09 + rand() * 0.14;
    cctx.strokeStyle = `rgba(176, 162, 140, ${alpha.toFixed(3)})`;
    cctx.lineWidth = 0.9 + rand() * 2.4;
    cctx.beginPath();
    cctx.moveTo(startX, startY);
    let px = startX;
    let py = startY;
    for (let seg = 0; seg < 6; seg++) {
      px += (rand() * 0.9 + 0.3) * 44;
      py += (rand() - 0.35) * 34;
      cctx.quadraticCurveTo(
        px - 18 + (rand() - 0.5) * 18,
        py + (rand() - 0.5) * 18,
        px,
        py
      );
    }
    cctx.stroke();

    // Very faint veining inside roughness map
    rctx.strokeStyle = `rgba(110, 110, 110, ${(alpha * 0.9).toFixed(3)})`;
    rctx.lineWidth = 1.2 + rand() * 2.0;
    rctx.beginPath();
    rctx.moveTo(startX, startY);
    rctx.lineTo(px, py);
    rctx.stroke();
  }

  // Crisp subtle slab grout seams
  cctx.strokeStyle = 'rgba(166, 152, 132, 0.45)';
  cctx.lineWidth = 2;
  bctx.strokeStyle = '#404040';
  bctx.lineWidth = 3;
  rctx.strokeStyle = '#d0d0d0';
  rctx.lineWidth = 3;

  for (const pos of [0, tile, size]) {
    cctx.beginPath();
    cctx.moveTo(pos, 0);
    cctx.lineTo(pos, size);
    cctx.moveTo(0, pos);
    cctx.lineTo(size, pos);
    cctx.stroke();

    bctx.beginPath();
    bctx.moveTo(pos, 0);
    bctx.lineTo(pos, size);
    bctx.moveTo(0, pos);
    bctx.lineTo(size, pos);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(pos, 0);
    rctx.lineTo(pos, size);
    rctx.moveTo(0, pos);
    rctx.lineTo(size, pos);
    rctx.stroke();
  }

  return {
    map: configureTexture(colorCanvas, 4, 4, true, anisotropy),
    roughnessMap: configureTexture(roughCanvas, 4, 4, false, anisotropy),
    bumpMap: configureTexture(bumpCanvas, 4, 4, false, anisotropy),
  };
}

function createLimestoneTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(23311);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = MUSEUM_PALETTE.ivory;
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, size, size);

  // Subtle ashlar stone blocks
  const rows = 4;
  const cols = 2;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW / 2 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const delta = (rand() - 0.5) * 14;
      const rv = Math.min(255, Math.max(0, 232 + delta));
      const gv = Math.min(255, Math.max(0, 223 + delta));
      const bv = Math.min(255, Math.max(0, 207 + delta));
      cctx.fillStyle = `rgb(${Math.round(rv)}, ${Math.round(gv)}, ${Math.round(bv)})`;
      cctx.fillRect(bx + 1, by + 1, colW - 2, rowH - 2);

      const bd = Math.round(132 + (rand() - 0.5) * 16);
      bctx.fillStyle = `rgb(${bd}, ${bd}, ${bd})`;
      bctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
    }

    // Horizontal course joint
    cctx.strokeStyle = 'rgba(170, 156, 134, 0.34)';
    cctx.lineWidth = 1.6;
    cctx.beginPath();
    cctx.moveTo(0, r * rowH);
    cctx.lineTo(size, r * rowH);
    cctx.stroke();

    bctx.strokeStyle = '#5a5a5a';
    bctx.lineWidth = 2.2;
    bctx.beginPath();
    bctx.moveTo(0, r * rowH);
    bctx.lineTo(size, r * rowH);
    bctx.stroke();
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const bright = rand() > 0.5;
    cctx.fillStyle = bright
      ? 'rgba(255,250,240,0.08)'
      : 'rgba(145,130,108,0.08)';
    cctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = bright ? 'rgba(165,165,165,0.2)' : 'rgba(98,98,98,0.2)';
    bctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(colorCanvas, 3, 2, true, anisotropy),
    bumpMap: configureTexture(bumpCanvas, 3, 2, false, anisotropy),
  };
}

function createWalnutTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const rand = seededNoise(99173);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = MUSEUM_PALETTE.darkWalnut;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.08) * 6 + (rand() - 0.5) * 8;
    const alpha = 0.14 + Math.abs(Math.sin(y * 0.11 + rand() * 0.3)) * 0.18;
    ctx.strokeStyle =
      wave > 0
        ? `rgba(82, 54, 41, ${alpha.toFixed(3)})`
        : `rgba(34, 20, 15, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + wave,
      size * 0.66,
      y - wave * 0.6,
      size,
      y
    );
    ctx.stroke();
  }

  return configureTexture(canvas, 1.5, 1.5, true, anisotropy);
}

function createLinenTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const rand = seededNoise(7717);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = MUSEUM_PALETTE.linenInset;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 2) {
    ctx.fillStyle =
      i % 4 === 0 ? 'rgba(196, 184, 165, 0.2)' : 'rgba(255, 252, 246, 0.2)';
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }

  // Soft archival mat vignette near edges
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.25,
    size / 2,
    size / 2,
    size * 0.72
  );
  grad.addColorStop(0, 'rgba(255, 252, 246, 0)');
  grad.addColorStop(1, 'rgba(155, 140, 120, 0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Micro texture flecks
  for (let k = 0; k < 240; k++) {
    ctx.fillStyle = 'rgba(160, 145, 126, 0.08)';
    ctx.fillRect(rand() * size, rand() * size, 1, 1);
  }

  return configureTexture(canvas, 1, 1, true, anisotropy);
}

function createTravertineTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const rand = seededNoise(51239);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D9CEBC';
  ctx.fillRect(0, 0, size, size);

  const step = size / 4;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const tint = (rand() - 0.5) * 14;
      ctx.fillStyle = `rgb(${Math.round(218 + tint)}, ${Math.round(
        207 + tint
      )}, ${Math.round(189 + tint)})`;
      ctx.fillRect(c * step + 1, r * step + 1, step - 2, step - 2);
    }
  }
  ctx.strokeStyle = 'rgba(150, 136, 114, 0.36)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  return configureTexture(canvas, 10, 10, true, anisotropy);
}

function createLawnTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const rand = seededNoise(31337);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = MUSEUM_PALETTE.courtyardGrass;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(148, 158, 124, 0.22)' : 'rgba(94, 104, 78, 0.22)';
    ctx.fillRect(x, y, 2, 3);
  }

  return configureTexture(canvas, 14, 14, true, anisotropy);
}

export function createMuseumMaterials(maxAnisotropy = 4): MuseumMaterialSet {
  const marble = createMarbleTextures(maxAnisotropy);
  const limestone = createLimestoneTextures(maxAnisotropy);
  const walnutMap = createWalnutTexture(maxAnisotropy);
  const linenMap = createLinenTexture(maxAnisotropy);
  const travertineMap = createTravertineTexture(maxAnisotropy);
  const lawnMap = createLawnTexture(maxAnisotropy);

  const textures: THREE.Texture[] = [
    marble.map,
    marble.roughnessMap,
    marble.bumpMap,
    limestone.map,
    limestone.bumpMap,
    walnutMap,
    linenMap,
    travertineMap,
    lawnMap,
  ];

  const ivoryLimestone = new THREE.MeshStandardMaterial({
    map: limestone.map,
    bumpMap: limestone.bumpMap,
    bumpScale: 0.02,
    roughness: 0.86,
    metalness: 0.0,
  });

  const warmStone = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.warmStone,
    bumpMap: limestone.bumpMap,
    bumpScale: 0.015,
    roughness: 0.84,
    metalness: 0.0,
  });

  const stoneTrim = new THREE.MeshStandardMaterial({
    color: '#D2C5AF',
    roughness: 0.78,
    metalness: 0.0,
  });

  const lightMarble = new THREE.MeshStandardMaterial({
    map: marble.map,
    roughnessMap: marble.roughnessMap,
    bumpMap: marble.bumpMap,
    bumpScale: 0.01,
    roughness: 1.0, // roughnessMap drives effective roughness ~0.25-0.35
    metalness: 0.02,
  });

  const darkMarbleInlay = new THREE.MeshStandardMaterial({
    color: '#46342B',
    roughness: 0.36,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const burgundyRunner = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.deepBurgundy,
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const slateRoof = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.slateRoof,
    roughness: 0.76,
    metalness: 0.08,
  });

  const plasterCeiling = new THREE.MeshStandardMaterial({
    color: '#E5DCCB',
    roughness: 0.94,
    metalness: 0.0,
  });

  const cofferRecess = new THREE.MeshStandardMaterial({
    color: '#CFC2AC',
    roughness: 0.92,
    metalness: 0.0,
  });

  const antiqueGold = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.antiqueGold,
    roughness: 0.32,
    metalness: 0.88,
  });

  const darkWalnut = new THREE.MeshStandardMaterial({
    map: walnutMap,
    roughness: 0.56,
    metalness: 0.0,
  });

  const frameWalnut = new THREE.MeshStandardMaterial({
    map: walnutMap,
    roughness: 0.48,
    metalness: 0.02,
  });

  const linenInset = new THREE.MeshStandardMaterial({
    map: linenMap,
    roughness: 0.95,
    metalness: 0.0,
  });

  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: MUSEUM_PALETTE.windowGlass,
    roughness: 0.1,
    metalness: 0.08,
    reflectivity: 0.92,
    transparent: true,
    opacity: 0.58,
  });

  const windowBacking = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.windowBacking,
    roughness: 0.9,
    metalness: 0.0,
  });

  const skylightGlass = new THREE.MeshStandardMaterial({
    color: '#FFF6E0',
    emissive: '#FFE4A8',
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.0,
  });

  const chandelierBulb = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.warmEmissive,
    emissive: '#FFDA8E',
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.0,
  });

  const forecourtTravertine = new THREE.MeshStandardMaterial({
    map: travertineMap,
    color: '#D5C7B0',
    roughness: 0.86,
    metalness: 0.0,
  });

  const courtyardLawn = new THREE.MeshStandardMaterial({
    map: lawnMap,
    roughness: 0.96,
    metalness: 0.0,
  });

  const topiaryFoliage = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.topiaryGreen,
    roughness: 0.9,
    metalness: 0.0,
  });

  const scaleMarker = new THREE.MeshStandardMaterial({
    color: MUSEUM_PALETTE.scaleMarker,
    roughness: 0.65,
    metalness: 0.08,
    transparent: true,
    opacity: 0.72,
  });

  const materials: THREE.Material[] = [
    ivoryLimestone,
    warmStone,
    stoneTrim,
    lightMarble,
    darkMarbleInlay,
    burgundyRunner,
    slateRoof,
    plasterCeiling,
    cofferRecess,
    antiqueGold,
    darkWalnut,
    frameWalnut,
    linenInset,
    windowGlass,
    windowBacking,
    skylightGlass,
    chandelierBulb,
    forecourtTravertine,
    courtyardLawn,
    topiaryFoliage,
    scaleMarker,
  ];

  return {
    ivoryLimestone,
    warmStone,
    stoneTrim,
    lightMarble,
    darkMarbleInlay,
    burgundyRunner,
    slateRoof,
    plasterCeiling,
    cofferRecess,
    antiqueGold,
    darkWalnut,
    frameWalnut,
    linenInset,
    windowGlass,
    windowBacking,
    skylightGlass,
    chandelierBulb,
    forecourtTravertine,
    courtyardLawn,
    topiaryFoliage,
    scaleMarker,
    dispose: () => {
      for (const tex of textures) tex.dispose();
      for (const mat of materials) mat.dispose();
    },
  };
}
