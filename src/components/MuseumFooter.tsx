import { PROJECT_META } from '../config/museumFoundation';

export function MuseumFooter() {
  return (
    <footer className="border-t border-rule bg-surface-subtle/60">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-8 text-xs leading-relaxed text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          <span className="font-medium text-ink-secondary">
            {PROJECT_META.title}
          </span>
          <span aria-hidden="true" className="mx-2 text-rule">
            ·
          </span>
          <span>{PROJECT_META.phaseLabel} Static Foundation</span>
        </p>
        <p>
          Planned stack: Cloudflare Pages, Workers, Supabase, Google Drive, and
          Three.js.
        </p>
      </div>
    </footer>
  );
}
