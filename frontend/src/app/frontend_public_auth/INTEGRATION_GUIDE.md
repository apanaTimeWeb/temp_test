# Frontend Public Auth — Integration Guide

## 1. Routes & Rewrites (`frontend/next.config.mjs`)
| Public URL | Destination | Legacy Redirect/Rewrite Kept |
|---|---|---|
| `/auth/login` | `/frontend_public_auth/auth_sign_in` | `/public_auth/*`, `/frontend_public/public_auth/auth_sign_in` |
| `/auth/signup` | `/frontend_public_auth/auth_account_registration` | `/public_auth/*`, `/frontend_public/public_auth/auth_account_registration` |
| `/auth/forgot-password` | `/frontend_public_auth/auth_password_recovery` | `/public_auth/*`, `/frontend_public/public_auth/auth_password_recovery` |
| `/auth/reset-password` | `/frontend_public_auth/auth_password_reset` | `/public_auth/*`, `/frontend_public/public_auth/auth_password_reset` |

## 2. Backend Endpoints (Read-Only Contracts)
All requests go through `@/lib/api` (`apiFetch`) with `credentials: 'include'`, `Accept-Language`, `X-CSRF-Token` (on mutations when CSRF cookie exists), and per-intent UUIDv4 `Idempotency-Key`.

| Submodule | Config File | Method & Path | Backend Controller |
|---|---|---|---|
| `auth_sign_in` | `config/public_auth_sign_in.url_config.ts` | `POST /api/auth/login` | `PublicAuthSignInCommandController` |
| `auth_account_registration` | `config/public_auth_registration.url_config.ts` | `POST /api/auth/signup` | `PublicAuthAccountRegistrationCommandController` |
| `auth_password_recovery` | `config/public_auth_password_recovery.url_config.ts` | `POST /api/auth/forgot-password` | `PublicAuthPasswordRecoveryCommandController` |
| `auth_password_reset` | `config/public_auth_password_reset.url_config.ts` | `POST /api/auth/reset-password` | `PublicAuthPasswordResetCommandController` |

## 3. Host Infrastructure Dependencies
- `@/lib/api` (`frontend/src/lib/api.ts`) — `/api/auth/` branch preserves raw `Response` while safely attaching non-conflicting JSON properties, `credentials: 'include'`, `Accept-Language`, and `X-CSRF-Token`.
- `@/lib/env` (`frontend/src/lib/env.ts`) — runtime auth path config.
- `@/lib/formValidationFocus` — invalid form scroll & focus helper.
- `@/lib/logger` — structured error-boundary logging (zero PII/payloads).
- `frontend/src/lib/i18n.ts` — merges all four `locales/public_auth_{en,hi}.json` fragments into namespace `AUTH`.
- `frontend/src/i18n/request.ts` — resolves `NEXT_LOCALE` cookie or `Accept-Language` header (`en` / `hi`, default `en`).
- `frontend/src/app/globals.css` & `frontend/tailwind.config.js` — semantic Tailwind v3.4.14 tokens including `--color-border-input`, `focus-ring`, and `--color-social-whatsapp`.

## 4. Verification Commands
```bash
cd frontend
npx eslint "src/app/frontend_public_auth/**/*.{ts,tsx}" src/lib/api.ts src/lib/api.test.ts src/i18n/request.ts public_auth_e2e/PublicAuthRoutes.spec.ts
npx vitest run src/app/frontend_public_auth src/lib/api.test.ts
npx tsc --noEmit
```
Live E2E (requires `:3000` and `:4000` running):
```bash
npx playwright test public_auth_e2e/PublicAuthRoutes.spec.ts
```
