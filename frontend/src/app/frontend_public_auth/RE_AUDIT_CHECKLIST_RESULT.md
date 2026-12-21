# Frontend Public Auth — Re-Audit Checklist Result

Last updated: `2026-12-21`
Scope: `frontend/src/app/frontend_public_auth/` (`Y = 4` submodules) + approved host files (`src/lib/api.ts`, `src/i18n/request.ts`, `public_auth_e2e/PublicAuthRoutes.spec.ts`)

## Submodule Summary
| Unit | Path | Rule 11c Business Files | EN/HI Keys | MSW Scenarios | Vitest Status | Runtime Certification |
|---|---|---|---|---|---|---|
| Unit 1 | `auth_sign_in` | `14` | `69/69` | `12` | `32/32` passed | Deferred (`:3000` / `:4000` stopped) |
| Unit 2 | `auth_account_registration` | `15` | `70/70` | `9` | `20/20` passed | Deferred (`:3000` / `:4000` stopped) |
| Unit 3 | `auth_password_recovery` | `10` | `46/46` | `9` | `18/18` passed | Deferred (`:3000` / `:4000` stopped) |
| Unit 4 | `auth_password_reset` | `15` | `58/58` | `10` | `21/21` passed | Deferred (`:3000` / `:4000` stopped) |

## Non-Runtime Fixes Closed in This Pass
1. Domain-root `layout.tsx` & `page.tsx`: replaced `text-primary`/`text-secondary`/`right-4`/`ring-primary` with `text-text-primary`/`text-text-secondary`/`end-4`/`ring-focus-ring`.
2. Domain-root docs (`public_auth_features.md`, `public_auth_forbidden.md`, `public_auth_theme_contract.md`): removed stale demo-fill & ZIP-era claims, synced Tailwind v3.4.14 + semantic token inventory, added `INTEGRATION_GUIDE.md` & `RE_AUDIT_CHECKLIST_RESULT.md`.
3. Status frontmatter aligned across all 4 submodules to `source_repaired_runtime_deferred`.
4. Host `frontend/src/lib/api.ts`: `/api/auth/` branch now attaches `Accept-Language`, `X-CSRF-Token` (on mutations), `Idempotency-Key` (when passed), and safely copies non-conflicting JSON props without overwriting read-only `Response` keys. Verified by new test in `frontend/src/lib/api.test.ts`.
5. Host `frontend/src/i18n/request.ts`: replaced hardcoded `'en'` with cookie (`NEXT_LOCALE`) + `Accept-Language` header allowlist (`en` / `hi`, default `en`).
6. E2E spec `frontend/public_auth_e2e/PublicAuthRoutes.spec.ts`: updated legacy `/frontend_public/public_auth` routes to `/frontend_public_auth`.

## Remaining Runtime Items (Explicitly Open — Not Claimed Passed)
- `05`: Live API round-trips against running backend `:4000`.
- `22`: Live server 401/403 enforcement & session revocation verification.
- `28`: `next build` route bundle sizes & live CWV (`LCP`, `INP`, `CLS`).
- `30`: Live browser verification across `320–1920px`, `200%` zoom, and `2×` text.
- `32` (live portion): Browser EN↔HI cookie/header reload verification on running `:3000` (static parity `100%`, `request.ts` fixed).
- Playwright execution of `public_auth_e2e/PublicAuthRoutes.spec.ts`.
