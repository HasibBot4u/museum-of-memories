import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EntranceStairs } from './architecture/EntranceStairs';
import { GalleryRoom } from './architecture/GalleryRoom';
import { GrandHall } from './architecture/GrandHall';
import { InternalStaircase } from './architecture/InternalStaircase';
import { MainEntrance } from './architecture/MainEntrance';
import { MuseumExterior } from './architecture/MuseumExterior';
import { MuseumFloorSystem } from './architecture/MuseumFloorSystem';
import { CameraRig, type CameraStatus } from './camera/CameraRig';
import type { CameraControlMode } from './camera/cameraControls';
import { InstancedEmptyFrames } from './components/InstancedEmptyFrames';
import { GROUND_FLOOR_SLOT_LAYOUT } from './layout/groundFloorLayout';
import type { CameraPreset } from './layout/museumCoordinates';
import { createMuseumMaterials } from './materials/museumMaterials';
import { MUSEUM_PALETTE } from './materials/palette';

import type { RendererDetails, WebGlContextState } from './rendererDiagnostics';
export type { WebGlContextState } from './rendererDiagnostics';

export interface MuseumRenderStats {
  calls: number;
  triangles: number;
  points: number;
  lines: number;
  geometries: number;
  textures: number;
  groundFloorSlots: number;
  isSoftwareGl: boolean;
  renderer: RendererDetails;
  contextState: WebGlContextState;
}

declare global {
  interface Window {
    __MUSEUM_RENDER_STATS__?: MuseumRenderStats;
  }
}

interface MuseumSceneProps {
  activePreset: CameraPreset;
  presetVersion: number;
  cameraMode: CameraControlMode;
  renderer: RendererDetails;
  contextState: WebGlContextState;
  onStatsUpdate?: (stats: MuseumRenderStats) => void;
  onCameraStatus?: (status: CameraStatus) => void;
}

/**
 * Connected neoclassical museum scene:
 * MuseumFloorSystem (sole owner of grounds, foundation, finished slabs, runner, walls) ->
 * Exterior Details -> Unified Extruded Entrance Stairs -> Open Main Door ->
 * Grand Hall -> Galleries -> Unified Extruded Internal Staircase.
 */
export function MuseumScene({
  activePreset,
  presetVersion,
  cameraMode,
  renderer: rendererDetails,
  contextState,
  onStatsUpdate,
  onCameraStatus,
}: MuseumSceneProps) {
  const { gl, scene, invalidate } = useThree();
  const isSoftwareGl = rendererDetails.type === 'software';
  const lastStatsKeyRef = useRef('');

  const materials = useMemo(
    () => createMuseumMaterials(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  // Remove stale diagnostics while the context is lost or the scene is unmounted.
  useEffect(() => {
    lastStatsKeyRef.current = '';
    if (contextState === 'active') invalidate();
    return () => { delete window.__MUSEUM_RENDER_STATS__; };
  }, [contextState, invalidate]);

  useEffect(() => {
    return () => {
      materials.dispose();
    };
  }, [materials]);

  // Rebuild the baked lighting after an actual restoration; the old GPU target contents are lost.
  useEffect(() => {
    if (contextState !== 'active') return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.38;
    invalidate();

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [contextState, gl, scene, invalidate]);

  // Measure true scene draw-calls and triangles after rendering completes
  useEffect(() => {
    const prevAutoReset = gl.info.autoReset;
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = prevAutoReset;
    };
  }, [gl]);

  useFrame(({ gl: renderer, scene: currentScene, camera }) => {
    if (contextState !== 'active' || gl.getContext().isContextLost()) return;
    renderer.info.reset();
    renderer.render(currentScene, camera);

    const stats: MuseumRenderStats = {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      points: renderer.info.render.points,
      lines: renderer.info.render.lines,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      groundFloorSlots: GROUND_FLOOR_SLOT_LAYOUT.length,
      isSoftwareGl,
      renderer: rendererDetails,
      contextState,
    };
    window.__MUSEUM_RENDER_STATS__ = stats;

    if (onStatsUpdate) {
      const key = `${stats.calls}:${stats.triangles}:${stats.geometries}:${stats.textures}:${stats.contextState}:${stats.renderer.type}:${stats.renderer.name}`;
      if (key !== lastStatsKeyRef.current) {
        lastStatsKeyRef.current = key;
        onStatsUpdate(stats);
      }
    }
  }, 1);

  return (
    <>
      <color attach="background" args={[MUSEUM_PALETTE.skyHorizon]} />
      <fog attach="fog" args={[MUSEUM_PALETTE.skyHorizon, 52, 138]} />

      {/* Balanced daylight + architectural interior lighting rig */}
      <hemisphereLight
        args={[MUSEUM_PALETTE.skyCoolFill, MUSEUM_PALETTE.skyGroundBounce, 0.44]}
      />
      <directionalLight
        position={[26, 32, 24]}
        intensity={1.75}
        color="#FFF0D6"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-near={5}
        shadow-camera-far={95}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
      {/* Gentle cool rim/fill so shaded exterior limestone retains crisp form */}
      <directionalLight
        position={[-20, 14, -22]}
        intensity={0.28}
        color="#C9D8EC"
      />

      {/* Unshadowed warm golden interior architectural lighting */}
      <pointLight
        position={[0, 8.2, 0]}
        intensity={14}
        distance={28}
        decay={2}
        color="#FFDFA8"
      />
      <pointLight
        position={[0, 5.4, -16]}
        intensity={10}
        distance={24}
        decay={2}
        color="#FFDEA6"
      />
      <pointLight
        position={[-19, 5.2, 0]}
        intensity={9}
        distance={22}
        decay={2}
        color="#FFE2B2"
      />
      <pointLight
        position={[19, 5.2, 0]}
        intensity={9}
        distance={22}
        decay={2}
        color="#FFE2B2"
      />
      <pointLight
        position={[0, 8.4, -31.5]}
        intensity={15}
        distance={28}
        decay={2}
        color="#FFE2AE"
      />

      {/* Collision-protected camera rig */}
      <CameraRig
        activePreset={activePreset}
        presetVersion={presetVersion}
        cameraMode={cameraMode}
        isSoftwareGl={isSoftwareGl}
        onCameraStatus={onCameraStatus}
      />

      {/* Sole source of truth for grounds, foundations, finished slabs, runner, and walls */}
      <MuseumFloorSystem materials={materials} />

      {/* Architectural details & unified extruded stairs */}
      <MuseumExterior materials={materials} />
      <EntranceStairs materials={materials} />
      <MainEntrance materials={materials} />
      <GrandHall materials={materials} />
      <GalleryRoom materials={materials} />
      <InternalStaircase materials={materials} />

      {/* All 100 Ground Floor slots rendered as empty archival linen frames */}
      <InstancedEmptyFrames slots={GROUND_FLOOR_SLOT_LAYOUT} materials={materials} />
    </>
  );
}
