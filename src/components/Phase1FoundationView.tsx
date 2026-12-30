import { ArrowLeft } from 'lucide-react';
import { FoundationStructureSection } from './FoundationStructureSection';
import { HeroSection } from './HeroSection';
import { MuseumFooter } from './MuseumFooter';
import { MuseumHeader } from './MuseumHeader';
import { UpcomingModesSection } from './UpcomingModesSection';

interface Phase1FoundationViewProps {
  onBackToPreview: () => void;
}

/**
 * Preserved Phase 1 foundation reference page, reachable from the Phase 2
 * 3D development preview overlay.
 */
export function Phase1FoundationView({
  onBackToPreview,
}: Phase1FoundationViewProps) {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <div className="sticky top-0 z-20 border-b border-[#3A261E]/15 bg-[#F2EBDD] px-5 py-2.5 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToPreview}
            className="inline-flex min-h-10 items-center gap-2 border border-[#3A261E]/25 bg-[#FAF6EE] px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#3A261E] transition hover:bg-[#E8DFCF] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B89A61] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-[#542B36]" aria-hidden="true" />
            <span>Back to 3D Preview</span>
          </button>
          <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#6E5643]">
            Phase 1 Foundation Record
          </span>
        </div>
      </div>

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
