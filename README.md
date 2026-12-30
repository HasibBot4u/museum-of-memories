# The Museum of Memories

**Status:** Phase 1 — Static Foundation (Audit Remediated)

**Production Worker URL:** `https://museum-of-memories.mdhosainp414.workers.dev`

The Museum of Memories is a long-term project to build a mobile-first, cinematic, interactive 3D museum website. Over future phases, it will house a palace-like multi-floor 3D museum featuring Story Mode, Free Mode, a controllable 3D character, spatial galleries for photos and videos, and a dedicated administration panel.

Phase 1 establishes only the clean, modular React + TypeScript + Vite repository foundation, Cloudflare Workers Static Assets deployment configuration, Bun lockfile, security baseline, domain identity model, and documentation.

## What Is Included in Phase 1

- Static React + TypeScript + Vite application integrated with `@cloudflare/vite-plugin` and `wrangler.jsonc`
- Restrained, mobile-first placeholder landing screen (no permanent architectural, colour, lighting, or interior design decisions)
- Clearly marked **Upcoming** descriptions for Story Mode and Free Mode (not interactive controls)
- Pure V1 foundation constants, 6 distinct branded identifier types (`FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`), opaque order-independent Friend Floor IDs, and strict capacity-aware slot validation with unit tests
- Persistent Bun lockfile (`bun.lock`) and zero unused template runtime dependencies
- Complete Phase 1 project documentation in `docs/`
- Strict `.gitignore` and placeholder-only `.env.example`

## What Is Explicitly Deferred

The following are **not** implemented in Phase 1:

- 3D museum engine (Three.js / React Three Fiber)
- Story Mode and Free Mode interactions
- 3D character, virtual joystick, touch-drag camera, and collision systems
- Admin Panel and authentication
- Cloudflare Worker API endpoints / backend server
- Google Drive, Google Picker, and OAuth
- Supabase / PostgreSQL database integration
- File uploads or media streaming

## Production Architecture

| Concern | Platform |
| --- | --- |
| Source of truth | GitHub (`HasibBot4u/museum-of-memories`) |
| Frontend hosting & future API | Cloudflare Workers with Static Assets (single Worker deployment) |
| Vite-to-Workers integration | `@cloudflare/vite-plugin` + `wrangler.jsonc` |
| Future database, auth, roles & permissions | Supabase (PostgreSQL) |
| Future physical photo & video storage | Google Drive (dedicated Museum Library & Google Picker) |
| Future 3D Museum Engine | Three.js / React Three Fiber |
| Development environment only | Google AI Studio |

## Package Manager & Scripts

Use **Bun** consistently across local development and Cloudflare builds (`bun.lock` is committed; do not add competing lockfiles).

```bash
bun install        # Install dependencies from bun.lock
bun run dev        # Start local Vite dev server on port 3000
bun run typecheck  # Run TypeScript type checking (tsc --noEmit)
bun run test       # Run domain foundation unit tests (tsx --test)
bun run build      # Typecheck, run unit tests, and build Vite + Worker output into dist/
bun run preview    # Preview the production build locally
bun run clean      # Remove generated dist/ output only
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
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── wrangler.jsonc
```

## Documentation

- [Project Charter](docs/PROJECT_CHARTER.md)
- [V1 Confirmed Decisions](docs/V1_DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Phase Plan](docs/PHASE_PLAN.md)
- [Security Baseline](docs/SECURITY_BASELINE.md)
- [Phase 1 Checklist](docs/PHASE1_CHECKLIST.md)

## Deploying to Cloudflare Workers via GitHub

This project uses **Cloudflare Workers Static Assets** via `@cloudflare/vite-plugin` and the committed root-level `wrangler.jsonc` — **not** Cloudflare Pages.

- **Build command:** `bun run build`
- **Deploy command:** `bunx wrangler deploy`
- **Required environment variables for Phase 1:** None (do not add a Gemini API key or any private secret to the frontend build).
