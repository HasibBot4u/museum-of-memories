# Project Charter — The Museum of Memories

## Purpose

The Museum of Memories is a long-term, mobile-first, cinematic, interactive 3D museum website designed to preserve and showcase shared memories (photos and videos) inside a palace-like spatial environment.

## Primary Experience Goals

- **Mobile-first accessibility:** Designed from the ground up for comfortable interaction on Android mobile devices while scaling cleanly to desktop screens.
- **Architectural permanence:** Every gallery floor uses fixed, predictable spatial slots with stable, opaque identifiers independent of display order.
- **Two complementary exploration modes:**
  - **Story Mode** offers a calm, controlled scroll-input walkthrough powered by a deterministic timeline focused exclusively on published, active, and available media.
  - **Free Mode** enables unrestricted physical exploration of all floors, corridors, and frames—including empty frames—using touch controls and physical collision boundaries with no teleportation.
- **Seamless bidirectional continuity:**
  - **Story → Free** preserves exact world position, floor, character orientation, camera state, and relevant door state without restarting.
  - **Free → Story** starts from the current world position and walks physically along valid walkable paths to the nearest valid future Story waypoint (no teleportation), resuming from the next unvisited published media.
- **Safe, sustainable stewardship:** Physical media stays in Google Drive, structured metadata and permissions live in Supabase, and both the static frontend and future backend API ship as a single Cloudflare Worker deployment.

## Environments & Ownership Boundaries

- **Development Environment:** Google AI Studio (used strictly for iterative development and previewing).
- **Source of Truth:** GitHub (`HasibBot4u/museum-of-memories`).
- **Production Frontend Hosting & Future API:** Cloudflare Workers with Static Assets (`https://museum-of-memories.mdhosainp414.workers.dev`), integrated via `@cloudflare/vite-plugin` and `wrangler.jsonc`.
- **Production Database & Auth:** Supabase PostgreSQL, authentication, roles, and permissions (Phase 4).
- **Physical Media Storage:** Google Drive dedicated Museum Library with narrow authorization (Phase 4).

The production application must never depend on Cloud Run, Cloudflare Pages, AI Studio hosting, or a Gemini API key.

## Phase 1 Charter Scope

Phase 1 delivers only the foundational repository, Bun dependency lockfile, Cloudflare Workers Static Assets configuration, documentation, security baseline, typed domain invariants with strict unit tests, and a restrained placeholder landing screen. No 3D scenes, API endpoints, backend integrations, authentication, media storage, or administration panels are built in Phase 1.

## Non-Goals for V1

- Dynamic or user-expandable slot counts per floor.
- Floor identities derived from mutable display order or floor numbers.
- Teleportation between rooms, floors, or slots in Free Mode or Free → Story transitions.
- Native browser smooth scrolling as the Story Mode animation engine.
- Permanent visual styling, interior architecture, lighting, or colour palettes during Phase 1.
- Inclusion of personal photos, private videos, real friend names, or copyrighted assets in the public repository foundation.
- Dependence on paid external services, Firebase, or Firestore.
