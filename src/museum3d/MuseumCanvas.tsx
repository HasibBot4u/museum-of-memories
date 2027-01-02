import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import type { CameraPreset } from './layout/museumCoordinates';
import { MuseumScene, type MuseumRenderStats } from './MuseumScene';
import type { CameraStatus } from './camera/CameraRig';
import { CAMERA_NEAR_PLANE, type CameraControlMode } from './camera/cameraControls';
import { observeWebGlContext, readRendererDetails, type RendererDetails, type WebGlContextState } from './rendererDiagnostics';

function probeWebGl(): RendererDetails | null {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    try { return readRendererDetails(gl); }
    finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  } catch {
    return null;
  }
}

function GraphicsFallback({ state, onRetry, onShowFoundation }: {
  state: 'lost' | 'error' | 'unsupported'; onRetry: () => void; onShowFoundation: () => void;
}) {
  const copy = {
    lost: ['Graphics Context Interrupted', 'The renderer lost its WebGL context. You can retry immediately to rebuild the palace scene.'],
    error: ['3D Preview Unavailable', 'The scene could not initialize. Retry the preview or open the foundation information.'],
    unsupported: ['WebGL 2 Unavailable', 'The palace preview needs WebGL 2. Try again or open the foundation information.'],
  }[state];
  return (
    <div className="absolute inset-0 z-[11] flex flex-col items-center justify-center bg-[#E0D5C1] px-6 text-center text-[#3A261E]">
      <h2 className="font-serif text-2xl font-medium" role="status">{copy[0]}</h2>
      <p className="mt-2 max-w-md text-sm text-[#5C493D]">{copy[1]}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onRetry} className="min-h-11 rounded-md border border-[#542B36] bg-[#542B36] px-5 py-2.5 text-sm font-medium text-[#EAE1D0] transition hover:bg-[#43212A]">
          Retry 3D Preview
        </button>
        <button type="button" onClick={onShowFoundation} className="min-h-11 rounded-md border border-[#3A261E]/25 bg-[#EAE1D0] px-5 py-2.5 text-sm font-medium text-[#3A261E] transition hover:bg-[#D8CCB7]">
          Open Foundation Info
        </button>
      </div>
    </div>
  );
}

class SceneErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Museum3D] Scene initialization error:', error, info.componentStack);
    this.props.onError();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

function RendererLifecycle({ onChange }: { onChange: (state: 'lost' | 'active') => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const context = gl.getContext();
    const cleanup = observeWebGlContext(gl.domElement, onChange, () => context.isContextLost());
    onChange(context.isContextLost() ? 'lost' : 'active');
    return cleanup;
  }, [gl, onChange]);
  return null;
}

interface MuseumCanvasProps {
  activePreset: CameraPreset;
  presetVersion: number;
  cameraMode: CameraControlMode;
  onShowFoundation: () => void;
  onStatsUpdate?: (stats: MuseumRenderStats) => void;
  onContextStateChange: (state: WebGlContextState) => void;
  onCameraStatus?: (status: CameraStatus) => void;
}

export function MuseumCanvas({ onContextStateChange, onShowFoundation, ...props }: MuseumCanvasProps) {
  const [probe, setProbe] = useState(probeWebGl);
  const [contextState, setContextState] = useState<WebGlContextState>(() => probe ? 'starting' : 'unsupported');
  const [key, setKey] = useState(0);
  const [renderer, setRenderer] = useState<RendererDetails | null>(null);
  const [initialPreset, setInitialPreset] = useState(props.activePreset);

  useEffect(() => { onContextStateChange(contextState); }, [contextState, onContextStateChange]);

  const retry = () => {
    const nextProbe = probeWebGl();
    setRenderer(null);
    setProbe(nextProbe);
    setContextState(nextProbe ? 'starting' : 'unsupported');
    setInitialPreset(props.activePreset);
    setKey((value) => value + 1);
  };
  const canRender = probe && contextState !== 'error';
  const fallback = contextState === 'lost' || contextState === 'error' || contextState === 'unsupported' ? contextState : null;
  const lowQuality = (renderer ?? probe)?.type !== 'hardware';

  return (
    <>
      {canRender && (
        <SceneErrorBoundary key={key} onError={() => setContextState('error')}>
          <div className="h-full w-full touch-none select-none" inert={contextState === 'lost'}>
            <Canvas
              frameloop={contextState === 'lost' ? 'never' : 'demand'}
              shadows={!lowQuality}
              dpr={lowQuality ? 1 : [1, 2]}
              camera={{ position: [initialPreset.position.x, initialPreset.position.y, initialPreset.position.z], fov: initialPreset.fov, near: CAMERA_NEAR_PLANE, far: 260 }}
              gl={{ antialias: probe.type === 'hardware', powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.84 }}
              onCreated={({ gl }) => setRenderer(readRendererDetails(gl.getContext()))}
            >
              <RendererLifecycle onChange={setContextState} />
              <MuseumScene {...props} renderer={renderer ?? probe} contextState={contextState} />
            </Canvas>
          </div>
        </SceneErrorBoundary>
      )}
      {fallback && <GraphicsFallback state={fallback} onRetry={retry} onShowFoundation={onShowFoundation} />}
    </>
  );
}
