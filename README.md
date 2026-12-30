# The Museum of Memories

**Status:** Phase 1 — Static Frontend Foundation

The Museum of Memories is a long-term project to build a mobile-first, cinematic, interactive 3D museum website. Over future phases, it will house a palace-like multi-floor 3D museum featuring Story Mode, Free Mode, a controllable 3D character, spatial galleries for photos and videos, and a dedicated administration panel.

Phase 1 establishes only the clean, modular React + TypeScript + Vite repository foundation, static build configuration, security baseline, and architectural documentation.

## What Is Included in Phase 1

- Static Vite + React + TypeScript application configured to output `dist/`
- Restrained, mobile-first placeholder landing screen (no permanent architectural, colour, lighting, or interior design decisions)
- Clearly marked **Upcoming** descriptions for Story Mode and Free Mode (not interactive controls)
- Pure V1 foundation constants and distinct identifier types (`FloorId`, `SlotId`, `MediaId`, `DriveFileId`) with unit tests
- Complete Phase 1 project documentation in `docs/`
- Strict `.gitignore` and placeholder-only `.env.example`

## What Is Explicitly Deferred

The following are **not** implemented in Phase 1:

- 3D museum engine (Three.js / React Three Fiber)
- Story Mode and Free Mode interactions
- 3D character, virtual joystick, touch-drag camera, and collision systems
- Admin Panel and authentication
- Google Drive, Google Picker, and OAuth
- Supabase / PostgreSQL backend or Cloudflare Workers API
- File uploads or media streaming

## Planned Production Architecture

| Concern | Production Platform |
| --- | --- |
| Source control & history | GitHub |
| Frontend hosting | Cloudflare Pages (static `dist/` build) |
| Backend API | Cloudflare Workers / Pages Functions |
| Database, auth, roles & permissions | Supabase (PostgreSQL) |
| Physical photo & video storage | Google Drive (via dedicated Museum Library & Google Picker) |
| 3D Museum Engine | Three.js / React Three Fiber (Phase 2+) |

Google AI Studio is used as a development environment only, not as the production hosting or database provider.

## Scripts

```bash
npm run dev        # Start local Vite dev server on port 3000
npm run typecheck  # Run TypeScript type checking (tsc --noEmit)
npm run build      # Build static production bundle into dist/
npm run preview    # Preview the built dist/ bundle locally
```

To run the Phase 1 pure logic unit tests:

```bash
npx tsx --test src/config/museumFoundation.test.ts
```

## Project Structure

```text
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PHASE1_CHECKLIST.md
│   ├── PHASE_PLAN.md
│   ├── PROJECT_CHARTER.md
│   ├── SECURITY_BASELINE.md
│   └── V1_DECISIONS.md
├── src/
│   ├── components/
│   │   ├── FoundationStructureSection.tsx
│   │   ├── HeroSection.tsx
│   │   ├── MuseumFooter.tsx
│   │   ├── MuseumHeader.tsx
│   │   └── UpcomingModesSection.tsx
│   ├── config/
│   │   ├── museumFoundation.test.ts
│   │   └── museumFoundation.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Documentation

- [Project Charter](docs/PROJECT_CHARTER.md)
- [V1 Confirmed Decisions](docs/V1_DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Phase Plan](docs/PHASE_PLAN.md)
- [Security Baseline](docs/SECURITY_BASELINE.md)
- [Phase 1 Checklist](docs/PHASE1_CHECKLIST.md)

## Deploying to Cloudflare Pages via GitHub

1. Push this repository to a GitHub repository.
2. In the Cloudflare dashboard, navigate to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repository and production branch (for example, `main`).
4. Configure build settings:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. No environment variables are required for Phase 1. Add only public `VITE_*` values in later phases, and keep all private secrets strictly inside Cloudflare Workers / Pages Functions secrets.
