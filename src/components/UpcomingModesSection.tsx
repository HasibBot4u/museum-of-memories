import { UPCOMING_MODES } from '../config/museumFoundation';

/**
 * Displays Story Mode and Free Mode strictly as upcoming, non-interactive sections.
 * Do not convert these into buttons or triggers until Phase 3 implements the
 * real 3D Character, scroll timeline, joystick, and collision systems.
 */
export function UpcomingModesSection() {
  return (
    <section
      id="modes"
      aria-labelledby="upcoming-modes-heading"
      className="border-b border-rule py-14 sm:py-16 lg:py-20"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            Planned experiences
          </p>
          <h2
            id="upcoming-modes-heading"
            className="mt-1.5 font-serif text-2xl font-medium tracking-tight text-ink sm:text-3xl"
          >
            Upcoming Exploration Modes
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
          Informational previews only. Neither mode is interactive in Phase 1.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {UPCOMING_MODES.map((mode) => (
          <article
            key={mode.id}
            aria-label={`${mode.name} — ${mode.status}`}
            className="flex flex-col border border-rule bg-surface p-6 sm:p-8"
          >
            <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-4">
              <h3 className="font-serif text-xl font-medium text-ink">
                {mode.name}
              </h3>
              <span className="text-xs font-medium text-ink-muted whitespace-nowrap shrink-0">
                {mode.status}
              </span>
            </div>

            <p className="mt-5 text-[15px] leading-[1.65] text-ink-secondary">
              {mode.summary}
            </p>

            <ul className="mt-5 space-y-2.5 text-sm leading-[1.55] text-ink-muted">
              {mode.plannedBehaviours.map((behaviour) => (
                <li key={behaviour} className="flex gap-3">
                  <span aria-hidden="true" className="text-rule select-none">
                    —
                  </span>
                  <span>{behaviour}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
