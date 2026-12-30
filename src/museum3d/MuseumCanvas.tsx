import { Component, type ErrorInfo, type ReactNode, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraPreset } from './layout/museumCoordinates';
import {
  MuseumScene,
  type MuseumRenderStats,
  type WebGlContextState,
} from './MuseumScene';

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
  {
    children: ReactNode;
    onShowFoundation: () => void;
    onRetry: () => void;
    onErrorCaptured?: (state: WebGlContextState) => void;
  },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Museum3D] Scene initialization error:', error, info.componentStack);
    this.props.onErrorCaptured?.('error');
  }

  private handleRetryClick = () => {
    this.setState({ hasError: false });
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#E0D5C1] px-6 text-center text-[#3A261E]">
          <h2 className="font-serif text-2xl font-medium">
            3D Preview Unavailable
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#5C493D]">
            This browser encountered a graphics issue while initializing the
            palace scene. You can retry the preview or inspect the museum foundation details.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetryClick}
              className="min-h-11 rounded-md border border-[#542B36] bg-[#542B36] px-5 py-2.5 text-sm font-medium text-[#EAE1D0] transition hover:bg-[#43212A]"
            >
              Retry 3D Preview
            </button>
            <button
              type="button"
              onClick={this.props.onShowFoundation}
              className="min-h-11 rounded-md border border-[#3A261E]/25 bg-[#EAE1D0] px-5 py-2.5 text-sm font-medium text-[#3A261E] transition hover:bg-[#D8CCB7]"
            >
              Open Foundation Info
            </button>
          </div>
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
  onStatsUpdate?: (stats: MuseumRenderStats) => void;
  onContextStateChange?: (state: WebGlContextState) => void;
}

export function MuseumCanvas({
  activePreset,
  presetVersion,
  onShowFoundation,
  onStatsUpdate,
  onContextStateChange,
}: MuseumCanvasProps) {
  const [probe] = useState<WebGlProbeResult>(() => probeWebGl());
  const [contextState, setContextState] = useState<WebGlContextState>(() =>
    probe.supported ? 'active' : 'unsupported'
  );
  const [canvasKey, setCanvasKey] = useState(0);

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const listenersRef = useRef<{
    lost: (e: Event) => void;
    restored: () => void;
  } | null>(null);

  const updateContextState = (next: WebGlContextState) => {
    setContextState(next);
    onContextStateChange?.(next);
  };

  // Report initial WebGL probe state upstream once
  useEffect(() => {
    onContextStateChange?.(probe.supported ? 'active' : 'unsupported');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guarantee cleanup of WebGL context listeners on unmount or canvas remount
  useEffect(() => {
    return () => {
      const el = canvasElRef.current;
      const listeners = listenersRef.current;
      if (el && listeners) {
        el.removeEventListener('webglcontextlost', listeners.lost, false);
        el.removeEventListener('webglcontextrestored', listeners.restored, false);
      }
      canvasElRef.current = null;
      listenersRef.current = null;
    };
  }, [canvasKey]);

  const handleRetry = () => {
    setCanvasKey((k) => k + 1);
    updateContextState(probe.supported ? 'active' : 'unsupported');
  };

  if (!probe.supported || contextState === 'lost') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E0D5C1] px-6 text-center text-[#3A261E]">
        <h2 className="font-serif text-2xl font-medium">
          {contextState === 'lost' ? 'Graphics Context Interrupted' : 'WebGL Not Supported'}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#5C493D]">
          {contextState === 'lost'
            ? 'The browser temporarily reclaimed the WebGL context. Retry the preview to rebuild the palace scene.'
            : 'The 3D palace preview requires WebGL. Switch to a WebGL-capable browser or view the foundation specification below.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {probe.supported && (
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-11 rounded-md border border-[#542B36] bg-[#542B36] px-5 py-2.5 text-sm font-medium text-[#EAE1D0] transition hover:bg-[#43212A]"
            >
              Retry 3D Preview
            </button>
          )}
          <button
            type="button"
            onClick={onShowFoundation}
            className="min-h-11 rounded-md border border-[#3A261E]/25 bg-[#EAE1D0] px-5 py-2.5 text-sm font-medium text-[#3A261E] transition hover:bg-[#D8CCB7]"
          >
            Open Foundation Info
          </button>
        </div>
      </div>
    );
  }

  return (
    <SceneErrorBoundary
      onShowFoundation={onShowFoundation}
      onRetry={handleRetry}
      onErrorCaptured={updateContextState}
    >
      <div className="h-full w-full touch-none select-none">
        <Canvas
          key={canvasKey}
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

            // Remove any prior listeners if remounted
            if (canvasElRef.current && listenersRef.current) {
              canvasElRef.current.removeEventListener(
                'webglcontextlost',
                listenersRef.current.lost,
                false
              );
              canvasElRef.current.removeEventListener(
                'webglcontextrestored',
                listenersRef.current.restored,
                false
              );
            }

            const handleLost = (e: Event) => {
              e.preventDefault();
              updateContextState('lost');
            };
            const handleRestored = () => {
              updateContextState('active');
            };

            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
            canvasElRef.current = canvas;
            listenersRef.current = { lost: handleLost, restored: handleRestored };
          }}
        >
          <MuseumScene
            activePreset={activePreset}
            presetVersion={presetVersion}
            isSoftwareGl={probe.isSoftwareGl}
            rendererInfo={probe.rendererInfo}
            contextState={contextState}
            onStatsUpdate={onStatsUpdate}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
