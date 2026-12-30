# Phase Plan — The Museum of Memories

This roadmap contains **exactly five phases**. **Only Phase 1 is active.** Do not start Phase 2 until Phase 1 remediation is verified and committed to GitHub.

## Phase 1 — Foundation, configuration, deployment and domain model (Current)
- Set up and audit the React, TypeScript, Vite, and Bun foundation (`bun.lock`).
- Integrate `@cloudflare/vite-plugin` and commit root-level `wrangler.jsonc` for Cloudflare Workers Static Assets SPA deployment (`https://museum-of-memories.mdhosainp414.workers.dev`).
- Remove unused template packages (`@google/genai`, `express`, `dotenv`, `@types/express`) and unsafe recursive asset copying.
- Maintain a pure, tested V1 domain model with 100 / 20 fixed capacities, 6 distinct branded IDs (`FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`), opaque order-independent `FloorId`s, and strict capacity-aware `SlotId` validation.
- Keep the restrained mobile-first placeholder screen, security baseline, and documentation aligned with the locked architecture.

## Phase 2 — 3D Museum World, palace architecture, floors, fixed spatial slots and a tested vertical slice
- Lock palace architecture, materials, colour palette, lighting direction, and interior mood.
- Integrate Three.js / React Three Fiber with mobile-first performance budgets.
- Build the Ground Floor Group Gallery (`100` fixed slot positions) and Friend Floor templates (`20` fixed slot positions each) bound to stable `SlotId`s.
- Render empty slots visibly as empty frames and deliver a tested vertical slice.

## Phase 3 — Character movement, camera, collision, Story Mode, Free Mode, mode transitions, media viewer and Story reset
- Add the 3D Character, exterior starting composition, collision geometry, and walkable area boundaries.
- Implement **Free Mode** (virtual joystick, independent touch-drag camera rotation, empty frame inspection, no teleportation).
- Implement **Story Mode** (controlled vertical scroll input with max speed, deterministic timeline that stops when input stops, pause-state camera inspection, eligible published/active/available media only, empty frames skipped, blank floors traversed without stopping, ending return outside, and clean reset).
- Implement bidirectional transitions (**Story → Free** preserving exact world state; **Free → Story** physically walking to the nearest valid future Story waypoint without teleportation).
- Build the media viewer and end-of-Story reset flow.

## Phase 4 — Admin Panel, Supabase, permissions, Google Drive Museum Library, uploads, file management and synchronization
- Add backend API endpoints inside the existing Cloudflare Worker deployment.
- Build the central Admin Panel and configure Supabase PostgreSQL tables, auth, roles, and Row Level Security keeping all 6 identifiers strictly separate.
- Integrate Google Drive dedicated Museum Library via Google Picker with narrow authorization scopes, uploads, file management, and synchronization.

## Phase 5 — Mobile optimization, performance, PWA, security, recovery, backups and launch testing
- Optimize rendering performance, frame times, and memory usage on real Android mobile devices.
- Add PWA capabilities and finalize production security hardening, error recovery, backup routines, and launch verification tests.
