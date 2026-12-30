import { Component, type ReactNode, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraPreset } from './layout/museumCoordinates';
import { MuseumScene } from './MuseumScene';

interface WebGlProbeResult {
  supported: boolean;
  isSoftwareGl: boolean;
  rendererInfo: string;
}

function probeWebGl(): WebGlProbeResult {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: false, rendererInfo: 'none' };
    }
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    const isSoftwareGl =
      /swiftshader|llvmpipe|software|angle.*swiftshader/i.test(renderer);

    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) {
      loseExt.loseContext();
    }

    return { supported: true, isSoftwareGl, rendererInfo: renderer };
  } catch {
    return { supported: false, isSoftwareGl: false, rendererInfo: 'error' };
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onShowFoundation: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#E8DFCF] px-6 text-center text-[#3A261E]">
          <h2 className="font-serif text-2xl font-medium">
            3D Preview Unavailable
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#5C493D]">
            This browser encountered a graphics issue while initializing the
            palace scene. You can still inspect the museum foundation details.
          </p>
          <button
            type="button"
            onClick={this.props.onShowFoundation}
            className="mt-6 min-h-11 rounded-md border border-[#3A261E]/25 bg-[#F2EBDD] px-5 py-2.5 text-sm font-medium text-[#3A261E] transition hover:bg-[#E2D6C2]"
          >
            Open Foundation Info
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface MuseumCanvasProps {
  activePreset: CameraPreset;
  presetVersion: number;
  onShowFoundation: () => void;
}

export function MuseumCanvas({
  activePreset,
  presetVersion,
  onShowFoundation,
}: MuseumCanvasProps) {
  const [probe] = useState<WebGlProbeResult>(() => probeWebGl());
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    setContextLost(false);
  }, []);

  if (!probe.supported || contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E8DFCF] px-6 text-center text-[#3A261E]">
        <h2 className="font-serif text-2xl font-medium">
          {contextLost ? 'Graphics Context Interrupted' : 'WebGL Not Supported'}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#5C493D]">
          The 3D palace preview requires WebGL. Switch to a WebGL-capable
          browser or view the Phase 1 foundation specification below.
        </p>
        <button
          type="button"
          onClick={onShowFoundation}
          className="mt-6 min-h-11 rounded-md border border-[#3A261E]/25 bg-[#F2EBDD] px-5 py-2.5 text-sm font-medium text-[#3A261E] transition hover:bg-[#E2D6C2]"
        >
          Open Foundation Info
        </button>
      </div>
    );
  }

  return (
    <SceneErrorBoundary onShowFoundation={onShowFoundation}>
      <div className="h-full w-full touch-none select-none">
        <Canvas
          frameloop="demand"
          shadows={!probe.isSoftwareGl}
          dpr={probe.isSoftwareGl ? 1 : [1, 2]}
          camera={{
            position: [
              activePreset.position.x,
              activePreset.position.y,
              activePreset.position.z,
            ],
            fov: activePreset.fov,
            near: 0.2,
            far: 260,
          }}
          gl={{
            antialias: !probe.isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.84,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
          }}
        >
          <MuseumScene
            activePreset={activePreset}
            presetVersion={presetVersion}
            isSoftwareGl={probe.isSoftwareGl}
            rendererInfo={probe.rendererInfo}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
