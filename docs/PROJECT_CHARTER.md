# Project Charter — The Museum of Memories

## Purpose

The Museum of Memories is a long-term, mobile-first, cinematic, interactive 3D museum website designed to preserve and showcase shared memories (photos and videos) inside a palace-like spatial environment.

## Primary Experience Goals

- **Mobile-first accessibility:** Designed from the ground up for comfortable interaction on Android mobile devices while scaling cleanly to desktop screens.
- **Architectural permanence:** Every gallery floor uses fixed, predictable spatial slots with stable identifiers rather than shifting, unbounded layouts.
- **Two complementary exploration modes:**
  - **Story Mode** offers a calm, scroll-paced cinematic walkthrough focused exclusively on published, active, and available media.
  - **Free Mode** enables unrestricted physical exploration of all floors, corridors, and frames—including empty frames—using touch controls and physical collision boundaries.
- **Seamless continuity:** Transitioning from Story Mode to Free Mode preserves the visitor's exact world position, floor, orientation, camera state, and relevant door state without resetting the experience.
- **Safe, sustainable stewardship:** Physical media stays in Google Drive, structured metadata and permissions live in Supabase, and the museum frontend ships as a lightweight static site on Cloudflare Pages.

## Environments & Ownership Boundaries

- **Development Environment:** Google AI Studio (used strictly for iterative development and previewing).
- **Source Control:** GitHub (source of truth for code, docs, and history).
- **Production Frontend Hosting:** Cloudflare Pages (serves the static Vite `dist/` bundle).
- **Production Backend API:** Cloudflare Workers / Pages Functions (planned).
- **Production Database & Auth:** Supabase PostgreSQL, authentication, roles, and permissions (planned).
- **Physical Media Storage:** Google Drive (planned, dedicated Museum Library with narrow authorization).

The production frontend must never depend on Cloud Run or AI Studio hosting.

## Phase 1 Charter Scope

Phase 1 delivers only the foundational repository, build tooling, documentation, security baseline, typed domain invariants, and a restrained placeholder landing screen. No 3D scenes, backend integrations, authentication, media storage, or administration panels are built in Phase 1.

## Non-Goals for V1

- Dynamic or user-expandable slot counts per floor.
- Teleportation between rooms or slots in Free Mode.
- Permanent visual styling, interior architecture, lighting, or colour palettes during Phase 1.
- Inclusion of personal photos, private videos, real friend names, or copyrighted assets in the public repository foundation.
- Dependence on paid external services for the Phase 1 foundation.
