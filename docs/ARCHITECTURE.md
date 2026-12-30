# Architecture — The Museum of Memories

## Production Architecture

The Museum of Memories deploys as a **single Cloudflare Worker** (`museum-of-memories`) that serves the static React frontend through **Workers Static Assets** today and will host the backend API in later phases.

```text
[ Visitors & Admins (Mobile-First Browser / Android) ]
                         │
                         ▼
   [ Cloudflare Workers — Static Assets & Future API ]
   https://museum-of-memories.mdhosainp414.workers.dev
   (@cloudflare/vite-plugin · wrangler.jsonc · dist/)
   (React · TypeScript · Three.js / R3F in Phase 2+)
            │                          │  (Phase 4)
            ▼                          ▼
   [ Supabase (PostgreSQL) ]     [ Google Drive ]
   Metadata · Floors · Friends   Actual photos & videos
   Slots · Media · Auth · Roles  Dedicated Museum Library
                                 (Google Picker import)
```

| Layer | Responsibility |
| --- | --- |
| GitHub | Source of truth and version history (`HasibBot4u/museum-of-memories`) |
| Cloudflare Workers (Static Assets) | Production frontend hosting and future API runtime |
| `@cloudflare/vite-plugin` + `wrangler.jsonc` | Persistent Vite-to-Workers build and deployment configuration |
| Supabase (Phase 4) | PostgreSQL metadata, admin authentication, roles, and permissions |
| Google Drive (Phase 4) | Physical photo and video storage inside a dedicated Museum Library |
| Three.js / React Three Fiber (Phase 2+) | Interactive 3D Museum Engine |
| Google AI Studio | Development environment only (never production hosting or DB) |

## Phase 1 Architecture (Current)

Phase 1 ships strictly as a **static Single-Page Application (SPA)** configured for Cloudflare Workers Static Assets with **no Worker `main` entrypoint and no API endpoints yet**:

- **Entry & Shell:** `index.html`, `src/main.tsx`, `src/App.tsx`
- **Build & Worker Config:** `vite.config.ts` (`import.meta.dirname`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@cloudflare/vite-plugin`), `wrangler.jsonc` (SPA fallback, observability, `workers_dev`, `preview_urls`), `tsconfig.json` (`strict: true`)
- **Package Management:** Bun with a single committed root `bun.lock`
- **Styling:** Tailwind CSS v4 (`src/index.css`) with restrained neutral variables and mobile-first responsive utilities. Native `scroll-behavior: smooth` is limited to Phase 1 anchor navigation and will **not** be used as the Story Mode animation engine.
- **Domain Foundation (`src/config/museumFoundation.ts`):** Pure constants, 6 branded ID types (`FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`), opaque order-independent Friend Floor ID creation, `reorderFloorDisplay`, and capacity-enforced `isValidSlotId` verified by `src/config/museumFoundation.test.ts`
- **Modular UI Components (`src/components/`):**
  - `MuseumHeader.tsx` — Minimal navigation header with in-page section anchors
  - `HeroSection.tsx` — Project title, concise overview, and Phase 1 status line
  - `UpcomingModesSection.tsx` — Non-interactive descriptions of Story Mode and Free Mode marked as Upcoming
  - `FoundationStructureSection.tsx` — Confirmed V1 fixed slot capacities and 6-identifier separation overview
  - `MuseumFooter.tsx` — Quiet project status footer

## Security & Asset Output Note

- The starter recursive `copy-unbundled-src-assets` Vite plugin was removed so arbitrary files under `src/assets` cannot be copied into public build output. Future approved public assets must be explicitly allowlisted or imported via Vite's bundler.
- Unused template runtime dependencies (`@google/genai`, `express`, `dotenv`, `@types/express`) were removed so the repository and production build remain completely independent of Express, Node server runtimes, and Gemini APIs.

## Future AI Studio Metadata Note

`metadata.json` retains `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` solely for compatibility with the AI Studio development container metadata schema. It is **not** read by Vite, React, Wrangler, or Cloudflare Workers, and the application contains zero Gemini API calls or key dependencies.

## Future Layer Boundaries (Phase 2–5)

- **Phase 2:** 3D palace architecture, floors, fixed slot coordinates (`SlotId`), empty frame geometry, and vertical slice.
- **Phase 3:** Character, camera, collision, deterministic Story Mode timeline (controlled vertical scroll input), Free Mode joystick/touch-drag controls, bidirectional mode transitions, media viewer, and Story reset.
- **Phase 4:** Cloudflare Worker API routes (`main` entrypoint added alongside Static Assets), Admin Panel, Supabase PostgreSQL schema separating all 6 IDs, RLS/roles, Google Drive Museum Library, Picker import, uploads, file management, and sync.
- **Phase 5:** Mobile optimization, performance budgets, PWA, security hardening, recovery, backups, and launch testing.
