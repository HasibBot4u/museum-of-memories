# Phase Plan — The Museum of Memories

This roadmap contains **exactly five phases**. **Phase 2 is active.** Do not start Phase 3 until Phase 2 is verified and approved.

## Phase 1 — Foundation, configuration, deployment and domain model (Completed)
- Set up and audited the React, TypeScript, Vite, and Bun foundation (`bun.lock`).
- Integrated `@cloudflare/vite-plugin` and committed root-level `wrangler.jsonc` for Cloudflare Workers Static Assets SPA deployment (`https://museum-of-memories.mdhosainp414.workers.dev`).
- Removed unused template packages (`@google/genai`, `express`, `dotenv`, `@types/express`) and unsafe recursive asset copying.
- Established a pure, tested V1 domain model with 100 / 20 fixed capacities, mutually unassignable `GroundFloorId` / `FriendFloorId` branded IDs (`FloorId` union), discriminated `FloorIdentityRecord`, Ground Floor permanently locked at `displayOrder: 0`, Friend Floors at positive integers, and strict runtime guards.
- Kept the restrained mobile-first placeholder screen, security baseline, and documentation aligned with the locked architecture.

## Phase 2 — 3D Museum World, palace architecture, floors, fixed spatial slots and a tested vertical slice (Current)
- Locked European neoclassical palace architecture, procedural PBR materials, heritage colour palette, lighting direction, and interior mood.
- Integrated Three.js (`0.188.0`) and React Three Fiber (`9.8.2`) with mobile-first performance budgets, `RoomEnvironment` PMREM lighting, software-WebGL fallback detection, and demand rendering.
- Built the Ground Floor Group Gallery (`100` fixed slot positions across 5 connected zones of 20 each) bound to `GROUND_FLOOR_ID` and `buildFloorSlotIds()`, plus reusable deterministic Friend Floor templates (`20` fixed slot positions each) accepting any valid `FriendFloorId`.
- Rendered all empty slots visibly as archival empty linen frames via `InstancedMesh` and delivered a connected vertical slice (`Exterior → Entrance Stairs → Main Door → Grand Hall → First Gallery → Internal Staircase`).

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
