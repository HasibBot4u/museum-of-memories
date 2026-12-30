import { useState } from 'react';
import { Phase1FoundationView } from './components/Phase1FoundationView';
import {
  DEVELOPER_CAMERA_PRESETS,
  type CameraPresetId,
} from './museum3d/layout/museumCoordinates';
import { MuseumCanvas } from './museum3d/MuseumCanvas';
import type { MuseumRenderStats, WebGlContextState } from './museum3d/MuseumScene';
import { PreviewOverlay } from './museum3d/PreviewOverlay';

/**
 * Root shell for Phase 2.1 of The Museum of Memories.
 *
 * Defaults to the full-screen 3D palace development preview while keeping
 * the complete Phase 1 foundation documentation view accessible via toggle.
 *
 * Future phase extension points:
 * - Phase 3: Character, camera, collision, Story/Free Mode, transitions, media viewer & reset
 * - Phase 4: Admin Panel, Supabase, permissions, Google Drive Museum Library & sync
 * - Phase 5: Mobile optimization, performance, PWA, security, backups & launch testing
 */
export default function App() {
  const [viewMode, setViewMode] = useState<'preview3d' | 'foundation'>('preview3d');
  const [activePresetId, setActivePresetId] = useState<CameraPresetId>('exterior');
  const [presetVersion, setPresetVersion] = useState(0);
  const [renderStats, setRenderStats] = useState<MuseumRenderStats | null>(null);
  const [contextState, setContextState] = useState<WebGlContextState>('active');

  const activePreset =
    DEVELOPER_CAMERA_PRESETS.find((preset) => preset.id === activePresetId) ??
    DEVELOPER_CAMERA_PRESETS[0];

  const handleSelectPreset = (id: CameraPresetId) => {
    setActivePresetId(id);
    setPresetVersion((v) => v + 1);
  };

  if (viewMode === 'foundation') {
    return (
      <Phase1FoundationView onBackToPreview={() => setViewMode('preview3d')} />
    );
  }

  return (
    <main className="relative h-svh w-full overflow-hidden bg-[#E0D5C1]">
      <MuseumCanvas
        activePreset={activePreset}
        presetVersion={presetVersion}
        onShowFoundation={() => setViewMode('foundation')}
        onStatsUpdate={setRenderStats}
        onContextStateChange={setContextState}
      />
      <PreviewOverlay
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onShowFoundation={() => setViewMode('foundation')}
        renderStats={renderStats}
        contextState={contextState}
      />
    </main>
  );
}
