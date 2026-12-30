# Security Baseline — The Museum of Memories

## Phase 1 Security Posture

Phase 1 contains **no authentication, no database connections, no OAuth flows, no file uploads, no API endpoints, and no secrets**. It is a purely static frontend build.

## Secret Management Rules

1. **Zero secrets in source control or frontend bundles:**
   - Never commit API keys, Supabase service-role keys, Google OAuth tokens, refresh tokens, client secrets, passwords, or private keys to GitHub.
   - Any variable prefixed with `VITE_` is embedded publicly into browser JavaScript by Vite and must **never** hold a secret.
2. **Environment file hygiene:**
   - `.env.example` contains placeholder variable names only and no valid credentials.
   - Real local files (`.env`, `.env.local`, `.dev.vars`, `.dev.vars.*`) must remain gitignored at all times.
3. **Cloudflare local secrets:**
   - Local Worker/Pages Functions secret files (`.dev.vars`, `.wrangler/`, `wrangler.local.toml`, `.cloudflare/`) are excluded in `.gitignore`.
   - Production server secrets must be configured exclusively in Cloudflare Secrets / encrypted environment bindings.
4. **Private credentials & service accounts:**
   - `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `credentials.json`, `client_secret*.json`, `token.json`, `*service-account*.json`, `*service_account*.json`, and `firebase-adminsdk-*.json` are excluded in `.gitignore`.

## Future-Phase Security Requirements (Phase 4 & 5)

- **Least-privilege Google Drive access:** Use Google Picker-based import targeting the dedicated Museum Library with narrow Drive authorization scopes rather than broad full-Drive access.
- **Server-side authorization:** All write operations, role changes, and private metadata queries must enforce authentication and role permissions on Cloudflare Workers / Pages Functions and Supabase Row Level Security (RLS)—never rely on client-side checks alone.
- **Identifier separation:** Never trust a raw `DriveFileId` as a `SlotId`, `MediaId`, or `FloorId`. Validate each identifier type strictly on the server before querying or mutating records.
- **Content safety:** Do not commit personal photos, private videos, real friend names, or copyrighted assets to the repository.
- **Safe rendering:** Use standard React escaping and explicit URL allow-listing when rendering media URLs or metadata captions. Do not inject untrusted HTML.

## Incident Hygiene

If any secret is ever accidentally committed to GitHub:
1. Revoke and rotate the credential immediately at the provider.
2. Remove it from the working tree and purge it from Git history.
3. Verify the replacement credential is stored strictly outside Git.
