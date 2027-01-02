# The Museum of Memories — OpenCode Instructions

## Project rules
- Preserve exactly five top-level project phases.
- Phase 2 remains the active phase until formally verified and approved.
- Do not start Phase 3 features without explicit approval.
- Do not implement Story Mode, Admin, Supabase or Google Drive in Phase 2.2.

## Architecture
- React, TypeScript, Vite, Three.js and React Three Fiber.
- Cloudflare Workers Static Assets.
- Supabase and Google Drive are deferred to Phase 4.
- Preserve the existing domain model and all fixed slot identities.
- Ground Floor has exactly 100 slots.
- Friend Floors have exactly 20 slots each.

## Camera and collision
- Keep camera and collision calculations pure and testable.
- Every movement must be collision checked.
- Never teleport through a wall, door, portal or staircase.
- Distinguish camera inspection from actual character movement.
- Do not label the temporary inspection controls as Free Mode.

## Build and verification
- Use Bun and the existing bun.lock.
- bun run typecheck
- bun run test
- bun run build
- Never claim Android/browser visual verification without actually testing it.

## Git and deployment
- Never directly push unreviewed changes to main.
- Use a feature branch and Cloudflare Preview first.
- Never change production Worker configuration without a clear reason.
- Preserve wrangler.jsonc unless an explicit architectural requirement exists.
