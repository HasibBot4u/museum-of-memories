import { PROJECT_META } from '../config/museumFoundation';

/**
 * Phase 1 restrained introduction.
 * Future phases will mount the 3D canvas entry surface separately rather than
 * coupling WebGL state to this static documentation shell.
 */
export function HeroSection() {
  return (
    <section
      id="overview"
      aria-labelledby="museum-title"
      className="border-b border-rule py-12 sm:py-16 lg:py-20"
    >
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-ink-muted sm:text-[13px]">
          <span>{PROJECT_META.phaseLabel}</span>
          <span aria-hidden="true" className="mx-2 text-rule">
            ·
          </span>
          <span>{PROJECT_META.statusLabel}</span>
        </p>

        <h1
          id="museum-title"
          className="mt-4 font-serif text-[clamp(2.25rem,5vw,3.6rem)] font-medium leading-[1.12] tracking-tight text-ink [text-wrap:balance]"
        >
          {PROJECT_META.title}
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-[1.7] text-ink-secondary sm:text-[17px]">
          {PROJECT_META.shortDescription}
        </p>

        <p className="mt-6 max-w-2xl text-sm leading-[1.65] text-ink-muted">
          This initial screen marks the static project foundation only. No 3D
          scenes, interactive exploration controls, media storage, or
          administration tools are active in Phase 1. Visual architecture,
          palette, lighting, and interior design will be decided in the 3D
          Museum phase.
        </p>
      </div>
    </section>
  );
}
