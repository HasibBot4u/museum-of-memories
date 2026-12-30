import {
  DISTINCT_IDENTIFIERS,
  FLOOR_SPECS,
} from '../config/museumFoundation';

/**
 * Summarizes the locked V1 spatial capacities and distinct identifier model
 * recorded in docs/V1_DECISIONS.md and enforced by src/config/museumFoundation.ts.
 */
export function FoundationStructureSection() {
  return (
    <section
      id="structure"
      aria-labelledby="structure-heading"
      className="py-14 sm:py-16 lg:py-20"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-ink-muted">
          Locked V1 architecture
        </p>
        <h2
          id="structure-heading"
          className="mt-1.5 font-serif text-2xl font-medium tracking-tight text-ink sm:text-3xl"
        >
          Fixed Gallery Structure & Data Boundaries
        </h2>
        <p className="mt-3 text-[15px] leading-[1.65] text-ink-secondary">
          Gallery capacity is intentionally fixed for Version 1 so every media
          slot has a stable identifier and predefined position in the future 3D
          scene.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {FLOOR_SPECS.map((spec) => (
          <div
            key={spec.kind}
            className="border-t border-rule pt-5"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-base font-medium text-ink">{spec.label}</h3>
              <span className="font-mono text-2xl font-medium tabular-nums text-ink shrink-0">
                {spec.slotCount}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Fixed media slots · Empty frames stay visible
            </p>
            <p className="mt-3 text-sm leading-[1.6] text-ink-secondary">
              {spec.summary}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-12 border-t border-rule pt-8">
        <h3 className="font-serif text-lg font-medium text-ink">
          Distinct Identifier Separation
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-[1.6] text-ink-muted">
          Future Supabase metadata and Google Drive storage records keep each
          identifier strictly separate.
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          {DISTINCT_IDENTIFIERS.map((item) => (
            <div key={item.typeName} className="border-b border-rule pb-4">
              <dt className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-sm font-medium text-ink">
                  {item.typeName}
                </span>
                <span className="text-xs text-ink-muted">{item.origin}</span>
              </dt>
              <dd className="mt-1.5 text-sm leading-[1.55] text-ink-secondary">
                {item.scope}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
