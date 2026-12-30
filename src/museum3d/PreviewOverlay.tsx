import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import {
  DEVELOPER_CAMERA_PRESETS,
  type CameraPresetId,
} from './layout/museumCoordinates';

interface PreviewOverlayProps {
  activePresetId: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  onShowFoundation: () => void;
}

/**
 * Restrained museum overlay for the Phase 2 full-screen 3D preview.
 * - No CSS backdrop-filter over WebGL canvas (solid high-contrast heritage panels)
 * - No side rails, no pulsing indicators, no fake Story/Free Mode buttons
 * - Collapsible bottom camera bar for unobstructed inspection on mobile
 */
export function PreviewOverlay({
  activePresetId,
  onSelectPreset,
  onShowFoundation,
}: PreviewOverlayProps) {
  const [controlsOpen, setControlsOpen] = useState(true);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top row: compact title plaque + Foundation Info button */}
      <div className="flex items-start justify-between gap-3">
        <header className="pointer-events-auto border border-[#3A261E]/20 bg-[#F2EBDD]/95 px-3.5 py-2 shadow-sm sm:px-4 sm:py-2.5">
          <h1 className="font-serif text-base font-medium leading-tight tracking-tight text-[#3A261E] sm:text-lg">
            The Museum of Memories
          </h1>
          <p className="mt-0.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#6E5643]">
            Phase 2 Development Preview
          </p>
        </header>

        <button
          type="button"
          onClick={onShowFoundation}
          className="pointer-events-auto inline-flex min-h-11 items-center gap-1.5 border border-[#3A261E]/20 bg-[#F2EBDD]/95 px-3.5 py-2 text-xs font-medium tracking-wide text-[#3A261E] shadow-sm transition hover:bg-[#E8DFCF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B89A61] sm:text-sm"
        >
          <Info className="h-4 w-4 text-[#542B36]" aria-hidden="true" />
          <span className="hidden sm:inline">Foundation Info</span>
          <span className="sm:hidden">Info</span>
        </button>
      </div>

      {/* Bottom row: collapsible developer camera presets */}
      <div className="flex flex-col items-center">
        <div className="pointer-events-auto w-full max-w-2xl border border-[#3A261E]/20 bg-[#F2EBDD]/95 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#3A261E]/12 px-3 py-1.5 sm:px-4">
            <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#6E5643]">
              Developer Camera Views
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen((prev) => !prev)}
              aria-expanded={controlsOpen}
              className="inline-flex min-h-9 min-w-9 items-center justify-center text-[#3A261E] transition hover:text-[#542B36] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61]"
              aria-label={controlsOpen ? 'Hide camera views' : 'Show camera views'}
            >
              {controlsOpen ? (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {controlsOpen && (
            <nav
              aria-label="Developer camera presets"
              className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-4 sm:gap-2 sm:p-2.5"
            >
              {DEVELOPER_CAMERA_PRESETS.map((preset) => {
                const isActive = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    aria-pressed={isActive}
                    className={`min-h-11 px-3 py-2 text-xs font-medium tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61] sm:text-[13px] ${
                      isActive
                        ? 'border border-[#542B36] bg-[#542B36] text-[#F2EBDD]'
                        : 'border border-[#3A261E]/20 bg-[#FAF6EE] text-[#3A261E] hover:border-[#B89A61] hover:bg-[#E8DFCF]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
