import { FoundationStructureSection } from './components/FoundationStructureSection';
import { HeroSection } from './components/HeroSection';
import { MuseumFooter } from './components/MuseumFooter';
import { MuseumHeader } from './components/MuseumHeader';
import { UpcomingModesSection } from './components/UpcomingModesSection';

/**
 * Root shell for Phase 1 of The Museum of Memories.
 *
 * Future phase extension points:
 * - Phase 2: 3D Museum World, palace architecture, floors, fixed spatial slots & vertical slice
 * - Phase 3: Character, camera, collision, Story/Free Mode, transitions, media viewer & reset
 * - Phase 4: Admin Panel, Supabase, permissions, Google Drive Museum Library & sync
 * - Phase 5: Mobile optimization, performance, PWA, security, backups & launch testing
 */
export default function App() {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <MuseumHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 sm:px-8">
        <HeroSection />
        <UpcomingModesSection />
        <FoundationStructureSection />
      </main>

      <MuseumFooter />
    </div>
  );
}
