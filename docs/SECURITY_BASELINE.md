# Security Baseline — The Museum of Memories

## Phase 1 Security Posture

Phase 1 contains **no authentication, no database connections, no OAuth flows, no file uploads, no API endpoints, and no secrets**. It is a static frontend hosted through Cloudflare Workers Static Assets.

## Supply-Chain & Build Output Controls

1. **Minimal dependencies & single lockfile:**
   - Unused template dependencies (`@google/genai`, `express`, `dotenv`, `@types/express`) are removed so unnecessary packages and blocked lifecycle scripts (`@google/genai` preinstall, `protobufjs` postinstall) are eliminated.
   - `bun.lock` is committed at the repository root and must remain the sole package-manager lockfile.
   - Never blindly run `bun pm trust` on blocked lifecycle scripts; only approve scripts whose purpose is verified and required.
2. **Safe static asset publishing:**
   - The recursive `copy-unbundled-src-assets` Vite plugin was removed to prevent accidental exposure of private files placed in `src/assets/`.
   - Only explicitly bundled/imported or allowlisted public assets may enter public `dist/` output.
3. **Clean script safety:**
   - `clean` removes only generated `dist/` build artifacts and never deletes source or Worker entrypoint files.

## Secret Management Rules

1. **Zero secrets in source control or frontend bundles:**
   - Never commit API keys, Supabase service-role keys, Google OAuth tokens, refresh tokens, client secrets, passwords, account IDs, or private keys to GitHub or `wrangler.jsonc`.
   - Any variable prefixed with `VITE_` is embedded publicly into browser JavaScript and must **never** hold a secret.
2. **Environment file hygiene:**
   - `.env.example` contains placeholder variable names only and no valid credentials.
   - Real local files (`.env`, `.env.local`, `.dev.vars`, `.dev.vars.*`) must remain gitignored at all times.
3. **Cloudflare local secrets:**
   - Local Wrangler secret files (`.dev.vars`, `.wrangler/`, `wrangler.local.toml`, `.cloudflare/`) are excluded in `.gitignore`.
   - Production server secrets belong exclusively in Cloudflare Worker Secrets / encrypted bindings (Phase 4).
4. **Private credentials & service accounts:**
   - `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `credentials.json`, `client_secret*.json`, `token.json`, `*service-account*.json`, `*service_account*.json`, and `firebase-adminsdk-*.json` are excluded in `.gitignore`.

## Future-Phase Security Requirements (Phase 4 & 5)

- **Least-privilege Google Drive access:** Use Google Picker-based import targeting the dedicated Museum Library with narrow Drive authorization scopes.
- **Server-side authorization:** Enforce auth, roles, and permissions on the Cloudflare Worker API and Supabase Row Level Security (RLS)—never rely on client-side checks alone.
- **Identifier separation:** Never substitute `FloorId`, `FriendId`, `SlotId`, `MediaId`, `DriveFileId`, or `DriveAccountId` for one another. Validate every ID strictly on the server before querying or mutating records.
- **Content safety:** Never commit personal photos, private videos, real friend names, or copyrighted assets to the repository.
- **Safe rendering:** Use standard React escaping and explicit URL allow-listing when rendering media URLs or metadata captions.

## Incident Hygiene

If any secret is ever accidentally committed to GitHub:
1. Revoke and rotate the credential immediately at the provider.
2. Remove it from the working tree and purge it from Git history.
3. Verify the replacement credential is stored strictly outside Git.
