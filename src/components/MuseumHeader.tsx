import { PROJECT_META } from '../config/museumFoundation';

interface NavLinkItem {
  readonly href: string;
  readonly label: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { href: '#overview', label: 'Overview' },
  { href: '#modes', label: 'Modes' },
  { href: '#structure', label: 'Structure' },
] as const;

export function MuseumHeader() {
  return (
    <header className="border-b border-rule bg-canvas/95">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-8">
        <a
          href="#overview"
          className="font-serif text-[15px] font-medium tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink sm:text-base"
        >
          {PROJECT_META.title}
        </a>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-6 shrink-0">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`${link.href === '#overview' ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-[44px] items-center px-2 text-[13px] text-ink-secondary transition-colors duration-150 hover:text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-0 sm:text-sm`}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
