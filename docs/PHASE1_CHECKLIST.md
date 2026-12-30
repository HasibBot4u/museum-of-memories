# Phase 1 Checklist

## Scope Boundaries
- [x] Phase 1 only — no Phase 2 work started
- [x] No 3D museum engine implemented
- [x] No Story Mode or Free Mode interactivity implemented
- [x] No Admin Panel implemented
- [x] No Google Drive, Google Picker, OAuth, Supabase, Firebase, Firestore, authentication, or file uploads implemented
- [x] No paid external services added
- [x] No fake working buttons or mock APIs
- [x] No personal photos, private videos, real friend names, or copyrighted assets included
- [x] No permanent architecture, colour, lighting, or interior design decisions locked

## Build & Deployment Readiness
- [x] React + TypeScript + Vite project structure
- [x] `npm run dev` configured
- [x] `npm run build` configured and outputs `dist/`
- [x] `npm run preview` configured
- [x] `npm run typecheck` configured (`tsc --noEmit`)
- [x] Static frontend compatible with GitHub + Cloudflare Pages deployment
- [x] Production frontend does not depend on Cloud Run or AI Studio hosting

## Documentation
- [x] `README.md`
- [x] `docs/PROJECT_CHARTER.md`
- [x] `docs/V1_DECISIONS.md`
- [x] `docs/ARCHITECTURE.md`
- [x] `docs/PHASE_PLAN.md`
- [x] `docs/SECURITY_BASELINE.md`
- [x] `docs/PHASE1_CHECKLIST.md`

## Security & Configuration
- [x] `.gitignore` excludes `node_modules`, `dist`, `.env*` (except `.env.example`), `.dev.vars`, private credentials, service account files, and Cloudflare local secret files
- [x] `.env.example` contains placeholder variable names only
- [x] No real secrets or fabricated credentials anywhere in code or docs

## Initial Interface
- [x] Displays "The Museum of Memories"
- [x] Displays a short description of the project
- [x] Displays a small Phase 1 development status
- [x] Shows Story Mode and Free Mode as clearly marked **Upcoming** sections (not working controls)
- [x] Responsive mobile-first layout verified on mobile and desktop viewports

## Verification
- [x] Pure domain foundation unit tests executed (`npx tsx --test src/config/museumFoundation.test.ts`)
- [x] `npm run typecheck` executed after final edits
- [x] `npm run build` executed after final edits and `dist/` inspected
- [x] Browser check performed across desktop and mobile viewports
