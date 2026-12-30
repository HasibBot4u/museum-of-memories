# Phase Plan — The Museum of Memories

This roadmap tracks major milestones. **Only Phase 1 is active.** Do not begin subsequent phases until Phase 1 is reviewed, pushed to GitHub, and connected to Cloudflare Pages.

## Phase 1 — Repository & Static Foundation (Current)
- Set up React, TypeScript, and Vite static build (`dist/`).
- Configure required scripts (`dev`, `build`, `preview`, `typecheck`).
- Establish `.gitignore`, placeholder-only `.env.example`, and security baseline.
- Document V1 decisions, architecture, phase plan, and Phase 1 checklist.
- Define pure, distinct domain identifier types and fixed V1 slot counts (`100` Ground Floor, `20` per Friend Floor) with unit tests.
- Deliver a restrained, mobile-first placeholder landing screen with Story Mode and Free Mode marked as Upcoming.

## Phase 2 — 3D Museum Architecture & Spatial Prototype (Planned)
- Lock palace architecture, materials, colour palette, lighting direction, and interior mood.
- Integrate Three.js / React Three Fiber with mobile-first performance budgets.
- Build the Ground Floor Group Gallery geometry with **100 fixed slot positions** and Friend Floor templates with **20 fixed slot positions**.
- Render empty slots visibly as empty frames with deterministic `SlotId` bindings.
- Implement collision boundaries and walkable area definitions.

## Phase 3 — Character, Free Mode & Story Mode (Planned)
- Add the 3D Character and exterior starting composition.
- Implement **Free Mode**: virtual joystick movement, separate touch-drag camera rotation, continuous collision-aware motion, no teleportation, and inspection of empty frames.
- Implement **Story Mode**: controlled vertical scroll input with maximum speed, stop-on-idle timeline, camera inspection while paused, stops limited to published/active/available media, and ending return/reset outside.
- Implement seamless **Story → Free** transition preserving world position, Floor, Character orientation, Camera state, and relevant door state.

## Phase 4 — Backend API, Supabase & Roles (Planned)
- Stand up Cloudflare Workers / Pages Functions API endpoints.
- Configure Supabase PostgreSQL schema separating `FloorId`, `SlotId`, `MediaId`, and `DriveFileId`.
- Implement admin authentication, role-based access control, and Row Level Security policies.

## Phase 5 — Google Drive Museum Library & Admin Panel (Planned)
- Build the central Admin Panel for floor/slot curation and publication state management.
- Integrate Google Picker-based import using narrow Google Drive authorization scopes targeting the dedicated Museum Library.
- Connect media delivery with safe caching, availability checks, and graceful fallback when an asset is unavailable.

## Phase 6 — Polish, Performance & Launch Readiness (Planned)
- Profile frame times, texture memory, and loading performance on real Android devices.
- Audit accessibility, reduced-motion behavior, security headers, and error handling.
- Finalize production deployment pipeline and archival documentation.
