import { useState } from 'react';
import { Activity, ChevronDown, ChevronUp, Eye, Info, Orbit } from 'lucide-react';
import {
  DEVELOPER_CAMERA_PRESETS,
  type CameraPresetId,
} from './layout/museumCoordinates';
import type { MuseumRenderStats, WebGlContextState } from './MuseumScene';
import type { CameraStatus } from './camera/CameraRig';
import type { CameraControlMode } from './camera/cameraControls';

interface PreviewOverlayProps {
  activePresetId: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  onShowFoundation: () => void;
  renderStats: MuseumRenderStats | null;
  contextState: WebGlContextState;
  cameraStatus: CameraStatus;
  cameraMode: CameraControlMode;
  onChangeCameraMode: (mode: CameraControlMode) => void;
}

/**
 * Museum overlay for the full-screen 3D preview.
 * - No CSS backdrop-filter over WebGL canvas (solid high-contrast heritage panels)
 * - No side rails, no pulsing indicators, no fake Story/Free Mode buttons
 * - Collapsible developer Diagnostics panel (collapsed by default)
 * - Collapsible bottom camera bar for unobstructed inspection on mobile
 */
export function PreviewOverlay({
  activePresetId,
  onSelectPreset,
  onShowFoundation,
  renderStats,
  contextState,
  cameraStatus,
  cameraMode,
  onChangeCameraMode,
}: PreviewOverlayProps) {
  const [controlsOpen, setControlsOpen] = useState(true);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5" inert={contextState === 'lost' || contextState === 'error' || contextState === 'unsupported'}>
      {/* Top row: compact title plaque + Diagnostics toggle + Foundation Info button */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <header className="pointer-events-auto border border-[#3A261E]/20 bg-[#EAE1D0]/95 px-3 py-2 shadow-sm sm:px-4 sm:py-2.5">
          <h1 className="font-serif text-base font-medium leading-tight tracking-tight text-[#3A261E] sm:text-lg">
            The Museum of Memories
          </h1>
          <p className="mt-0.5 text-[10px] font-medium tracking-[0.12em] uppercase text-[#6E5643] sm:text-[11px]">
            Phase 2.2 Development Preview
          </p>
        </header>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setDiagnosticsOpen((prev) => !prev)}
              aria-label="Diagnostics"
              aria-expanded={diagnosticsOpen}
              className={`inline-flex min-h-11 items-center gap-1.5 border px-2.5 py-2 text-xs font-medium tracking-wide shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B89A61] sm:px-3 sm:text-sm ${
                diagnosticsOpen
                  ? 'border-[#542B36] bg-[#542B36] text-[#EAE1D0]'
                  : 'border-[#3A261E]/20 bg-[#EAE1D0]/95 text-[#3A261E] hover:bg-[#DDD1BE]'
              }`}
            >
              <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Diagnostics</span>
            </button>

            <button
              type="button"
              onClick={onShowFoundation}
              className="inline-flex min-h-11 items-center gap-1.5 border border-[#3A261E]/20 bg-[#EAE1D0]/95 px-3 py-2 text-xs font-medium tracking-wide text-[#3A261E] shadow-sm transition hover:bg-[#DDD1BE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B89A61] sm:px-3.5 sm:text-sm"
            >
              <Info className="h-4 w-4 shrink-0 text-[#542B36]" aria-hidden="true" />
              <span className="hidden sm:inline">Foundation Info</span>
              <span className="sm:hidden">Info</span>
            </button>
          </div>

          {diagnosticsOpen && (
            <section
              aria-label="Developer render diagnostics"
              className="absolute right-3 top-24 max-h-[45svh] w-64 max-w-[calc(100vw-1.5rem)] overflow-auto border border-[#3A261E]/25 bg-[#EAE1D0]/95 p-3 text-xs text-[#3A261E] shadow-md sm:right-5 sm:top-24 sm:w-72"
            >
              <div className="mb-2 border-b border-[#3A261E]/15 pb-1 text-[10px] font-semibold tracking-[0.12em] uppercase text-[#542B36]">
                Developer Diagnostics
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 tabular-nums">
                <dt className="text-[#6E5643]">Context</dt>
                <dd className="text-right font-medium capitalize">
                  {contextState}
                </dd>

                <dt className="text-[#6E5643]">Mode</dt>
                <dd className="text-right font-medium">
                  {renderStats ? { hardware: 'Hardware GPU confirmed', software: 'Software renderer confirmed', unknown: 'Renderer type unknown' }[renderStats.renderer.type] : 'Pending'}
                </dd>

                <dt className="text-[#6E5643]">Draw calls</dt>
                <dd className="text-right font-medium">{renderStats?.calls ?? '—'}</dd>

                <dt className="text-[#6E5643]">Triangles</dt>
                <dd className="text-right font-medium">
                  {renderStats ? renderStats.triangles.toLocaleString() : '—'}
                </dd>

                <dt className="text-[#6E5643]">Geometries</dt>
                <dd className="text-right font-medium">{renderStats?.geometries ?? '—'}</dd>

                <dt className="text-[#6E5643]">Textures</dt>
                <dd className="text-right font-medium">{renderStats?.textures ?? '—'}</dd>

                <dt className="text-[#6E5643]">Ground slots</dt>
                <dd className="text-right font-medium">{renderStats?.groundFloorSlots ?? '—'}</dd>
              </dl>

              <div className="mt-2 border-t border-[#3A261E]/12 pt-1.5">
                <div className="text-[10px] text-[#6E5643]">Renderer</div>
                <div className="mt-0.5 break-words text-[10px] leading-snug text-[#3A261E]">
                  {renderStats?.renderer.name ?? 'Waiting for WebGL frame'}
                </div>
                <p className="mt-1.5 text-[10px] leading-snug text-[#6E5643]">
                  Dev preview stats — not measured Android FPS.
                </p>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom row: collapsible developer camera presets */}
      <div className="flex flex-col items-center">
        <div className="pointer-events-auto w-full max-w-2xl border border-[#3A261E]/20 bg-[#EAE1D0]/95 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#3A261E]/12 px-3 py-1.5 sm:px-4">
            <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#6E5643]">
              Developer Camera Views
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen((prev) => !prev)}
              aria-expanded={controlsOpen}
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-[#3A261E] transition hover:text-[#542B36] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61]"
              aria-label={controlsOpen ? 'Hide camera views' : 'Show camera views'}
            >
              {controlsOpen ? (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {cameraStatus === 'blocked' && <p role="status" className="px-3 py-2 text-xs text-[#542B36]">No clear route to that view. Try another view or adjust the camera.</p>}
          {cameraStatus === 'manual' && (
            <p className="px-3 pt-2 text-[11px] leading-snug text-[#6E5643] sm:px-4">
              {cameraMode === 'look'
                ? 'Manual inspection active — drag to look around freely, pinch or scroll to move (sliding along surfaces), or pick a camera view to reset framing.'
                : 'Manual inspection active — drag to circle a nearby point, pinch or scroll to zoom, or pick a camera view to reset framing.'}
            </p>
          )}

          {controlsOpen && (
            <>
              <div className="flex flex-col gap-2 px-2 pt-2 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:pt-2.5">
                <div
                  role="group"
                  aria-label="Camera control mode"
                  className="inline-flex w-full border border-[#3A261E]/20 bg-[#FAF6EE] p-0.5 sm:w-auto"
                >
                  <button
                    type="button"
                    aria-pressed={cameraMode === 'look'}
                    onClick={() => onChangeCameraMode('look')}
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 px-3 text-xs font-medium tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61] sm:flex-none sm:text-[13px] ${
                      cameraMode === 'look'
                        ? 'bg-[#542B36] text-[#EAE1D0]'
                        : 'text-[#3A261E] hover:bg-[#E0D5C1]'
                    }`}
                  >
                    <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Look
                  </button>
                  <button
                    type="button"
                    aria-pressed={cameraMode === 'orbit'}
                    onClick={() => onChangeCameraMode('orbit')}
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 px-3 text-xs font-medium tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61] sm:flex-none sm:text-[13px] ${
                      cameraMode === 'orbit'
                        ? 'bg-[#542B36] text-[#EAE1D0]'
                        : 'text-[#3A261E] hover:bg-[#E0D5C1]'
                    }`}
                  >
                    <Orbit className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Orbit
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-[#6E5643]">
                  {cameraMode === 'look'
                    ? 'Drag to look from where you stand. Pinch or scroll to move; you slide along walls, floors and obstacles.'
                    : 'Drag to circle a nearby point. Pinch or scroll to zoom in or out.'}
                </p>
              </div>

              <nav
                aria-label="Developer camera presets"
                className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-4 sm:gap-2 sm:p-2.5"
              >
                {DEVELOPER_CAMERA_PRESETS.map((preset) => {
                  const isActive = preset.id === activePresetId && (cameraStatus === 'ready' || cameraStatus === 'moving');
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      aria-pressed={isActive}
                      className={`min-h-11 px-3 py-2 text-xs font-medium tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61] sm:text-[13px] ${
                        isActive
                          ? 'border border-[#542B36] bg-[#542B36] text-[#EAE1D0]'
                          : 'border border-[#3A261E]/20 bg-[#FAF6EE] text-[#3A261E] hover:border-[#B89A61] hover:bg-[#E0D5C1]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </nav>

              <p className="border-t border-[#3A261E]/12 px-3 py-1.5 text-[10px] leading-snug text-[#6E5643] sm:px-4">
                {cameraMode === 'look'
                  ? 'Keyboard: Arrows rotate · W/S move · A/D strafe · Select a view to reset framing.'
                  : 'Keyboard: Arrows orbit · W/S zoom · A/D rotate · Select a view to reset framing.'}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
