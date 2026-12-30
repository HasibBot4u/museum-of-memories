import { FoundationStructureSection } from './components/FoundationStructureSection';
import { HeroSection } from './components/HeroSection';
import { MuseumFooter } from './components/MuseumFooter';
import { MuseumHeader } from './components/MuseumHeader';
import { UpcomingModesSection } from './components/UpcomingModesSection';

/**
 * Root shell for Phase 1 of The Museum of Memories.
 *
 * Future phase extension points:
 * - Phase 2: Mount the 3D Museum Engine viewport (Three.js / React Three Fiber)
 * - Phase 3: Wire Story Mode timeline, Free Mode joystick/camera, and state handoff
 * - Phase 4–5: Connect Cloudflare Workers API, Supabase auth/metadata, and Admin Panel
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
