# Phase 1 Checklist

Checks are separated into **Automated** (commands executed directly in the workspace) and **Manual / External** (requires GitHub, Cloudflare Dashboard, or real Android device verification). Items are marked `[x]` only when actually verified.

## Scope & Safety Boundaries
- [x] Phase 1 only — Phase 2 has not started
- [x] Existing landing page design preserved without redesign
- [x] No 3D museum engine, Story Mode, Free Mode, Admin Panel, or API endpoint implemented
- [x] No Google Drive, Google Picker, OAuth, Supabase, Firebase, Firestore, auth, or uploads implemented
- [x] No paid external services added
- [x] No personal photos, private videos, real friend names, or copyrighted assets committed

## Architecture & Configuration
- [x] Production host locked to Cloudflare Workers Static Assets (`https://museum-of-memories.mdhosainp414.workers.dev`)
- [x] Documentation updated to remove outdated Cloudflare Pages hosting instructions
- [x] Roadmap consolidated to exactly 5 phases
- [x] Root `wrangler.jsonc` created with `museum-of-memories`, compatibility date `2026-12-30`, `workers_dev`, `preview_urls`, observability, and SPA fallback (no secrets, no `main`)
- [x] `vite.config.ts` uses `import.meta.dirname`, integrates `@cloudflare/vite-plugin`, and removes recursive `copy-unbundled-src-assets`
- [x] Unused template dependencies (`@google/genai`, `express`, `dotenv`, `@types/express`) removed; build tools moved to `devDependencies`
- [x] Misleading `lint` script removed; `clean` removes only `dist`
- [x] `.gitignore` preserves secret/credential exclusions and does not ignore `bun.lock`
- [x] `.env.example` contains placeholders only
- [x] `metadata.json` capability (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`) audited and documented as AI Studio compatibility only (unused by production build)

## Domain Model (V1 Rules)
- [x] Ground Floor fixed at exactly 100 slots (`slot-001`–`slot-100`); Friend Floors fixed at exactly 20 slots (`slot-001`–`slot-020`)
- [x] All 6 distinct identity concepts kept separate (`FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, `DriveAccountId`)
- [x] `GroundFloorId` and `FriendFloorId` are mutually unassignable branded types forming the `FloorId` union
- [x] `FloorIdentityRecord` is a strict discriminated union (`GroundFloorIdentityRecord | FriendFloorIdentityRecord`) with runtime validation
- [x] Ground Floor `displayOrder` is permanently `0` and cannot be moved; Friend Floor `displayOrder` must be a positive integer (`>= 1`)
- [x] `reorderFloorDisplay<T>` preserves permanent IDs, `kind`, and valid extension properties without mutating the original object
- [x] Friend Floor `FriendFloorId` is opaque and independent of `displayOrder`
- [x] `isValidSlotId` enforces both syntax and numeric capacity bounds (`001–100` Ground, `001–020` Friend)
- [x] `V1_DECISIONS.md` records both **Story → Free** and **Free → Story** transitions and blank-floor traversal

## Workspace Automated Verification
- [x] `bun pm untrusted` run after dependency cleanup (0 blocked lifecycle scripts)
- [x] `bun install` succeeded and updated root `bun.lock`
- [x] `bun run typecheck` (`tsc --noEmit`) passed — including `@ts-expect-error` compile-time assertions for `GroundFloorId`, `FriendFloorId`, `FloorId`, `friendId`, and Ground `displayOrder: 0`
- [x] `bun run test` (`tsx --test src/config/museumFoundation.test.ts`) passed (**11/11** tests passed, 0 failed)
- [x] `bun run build` (`typecheck && test && vite build`) succeeded (`dist/` built cleanly in `312ms`)
- [x] `bunx wrangler --version` verified (`4.177.0`)
- [x] `dist/wrangler.json`, `dist/.assetsignore`, `dist/index.html`, and CSS/JS assets verified (zero Gemini/Express references)
- [x] Earlier browser check verified desktop (`1440×900`) and mobile (`390×844`) layout (0 console errors/warnings, 0 overflow); not re-run for this non-visual domain-model patch

## Cloudflare Deployment & Manual Verification (Pending Owner Confirmation)
- [ ] Commit and push the latest Phase 1 patch to GitHub (`HasibBot4u/museum-of-memories`)
- [ ] Confirm the latest Cloudflare Workers Build Log corresponds to the latest GitHub commit and completes `bun run build` + `bunx wrangler deploy` successfully
- [ ] Confirm live deployment at `https://museum-of-memories.mdhosainp414.workers.dev` after the matching commit build succeeds
- [ ] Manually inspect on a physical Android mobile browser
