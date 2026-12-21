# Public Auth Domain — Feature Map

## Purpose and ownership

This domain owns the public authentication UI for sign-in, account registration, password recovery, and password reset under `frontend/src/app/frontend_public_auth/`. Each workflow is an autonomous child route with its own form, API boundary, schema, constants, types, utils, URL config, hooks, mocks, tests, host stubs, run harness, locale fragments, and documentation trio. Shared business folders and cross-module imports are prohibited; small auth-specific UI (such as brand banners and error boundaries) is kept module-local.

## Physical structure

```text
frontend_public_auth/
├── layout.tsx
├── page.tsx                         # route-only compatibility redirect shell
├── public_auth_features.md
├── public_auth_forbidden.md
├── public_auth_theme_contract.md
├── INTEGRATION_GUIDE.md
├── RE_AUDIT_CHECKLIST_RESULT.md
├── auth_sign_in/
├── auth_account_registration/
├── auth_password_recovery/
└── auth_password_reset/
```

The root `page.tsx` is not a form dispatcher. It allowlists the four existing `?view=` values and redirects them to their child routes under `/frontend_public_auth/*`; omitted/empty values default to sign-in and unknown/prototype values (`constructor`, `toString`, `__proto__`) render the localized safe unavailable state. Host rewrites live in `frontend/next.config.mjs`.

## Child route inventory

| Child module | Workflow | Frozen request behavior | Public route | Backend owner |
|---|---|---|---|---|
| `auth_sign_in/` | Sign in and role navigation context | `{ email, password, role }`; `POST /api/auth/login` | `/auth/login` | `PublicAuthSignInCommandController` |
| `auth_account_registration/` | Account registration | `ownerName`, `libraryName`, `email`, `phone`, `password` (`confirmPassword` client-only); `POST /api/auth/signup` | `/auth/signup` | `PublicAuthAccountRegistrationCommandController` |
| `auth_password_recovery/` | Request password recovery | `{ identity }` only; `POST /api/auth/forgot-password` | `/auth/forgot-password` | `PublicAuthPasswordRecoveryCommandController` |
| `auth_password_reset/` | Six-digit OTP and password reset | `{ otp, newPassword }` (`confirmPassword` client-only); `POST /api/auth/reset-password` | `/auth/reset-password` | `PublicAuthPasswordResetCommandController` |

No separate OTP route or API is invented because the backend contract submits OTP together with `newPassword`. The login role selector is navigation context only; the post-login redirect uses the server-verified `role` from the response envelope when present.

## API and security boundaries

All four modules use the host `apiFetch` transport (`@/lib/api`), attaching `credentials: 'include'`, `Accept-Language`, `X-CSRF-Token` (on mutating methods when a CSRF cookie is present), and per-intent UUIDv4 `Idempotency-Key`. Error messages are mapped safely from structured backend `errorCode` values to localized EN/HI copy without exposing raw server prose, stacks, or transport details. Credentials, identity, OTP, and request payloads are never written to URL state, browser storage, or logs.

## Forms and interaction behavior

- **Sign-in (`auth_sign_in`):** Role selector pressed state, email/password validation, password visibility toggle, `?registered=1` confirmation banner, pending lock, safe error/retry handling, WhatsApp enquiry CTA, and server-verified role navigation.
- **Registration (`auth_account_registration`):** Six visible fields, DTO-mirrored Zod validation (phone stripped to `/^\+91\s?\d{10}$/`), password visibility/strength meter, unsaved-changes leave dialog with Tab/Shift+Tab focus trap and Escape restore, pending lock, and safe retry.
- **Recovery (`auth_password_recovery`):** Single `identity` field (max 255), enumeration-safe confirmation view, unsaved-changes leave dialog with focus trap and Escape restore, pending lock, and safe retry.
- **Reset (`auth_password_reset`):** Six-slot numeric OTP input (paste, arrow keys, backspace, 320px-safe padding), hidden aggregate OTP sync, password confirmation and strength meter, unsaved-changes leave dialog with focus trap and Escape restore, pending lock, and completion state.

## No demo-fill controls

Mock demo-fill buttons and prefilled demo defaults are prohibited and absent from all four submodules. Synthetic fixtures live exclusively under `mocks/` and `tests/`.

## Localization and design

Each child owns English and Hindi `AUTH` locale fragments under `locales/public_auth_{en,hi}.json`. Host `frontend/src/lib/i18n.ts` deep-merges all four fragments into the `AUTH` namespace, and `frontend/src/i18n/request.ts` resolves locale from the allowlisted `NEXT_LOCALE` cookie or `Accept-Language` header (`en` / `hi`, default `en`). UI consumes semantic Tailwind v3.4.14 tokens defined in `frontend/src/app/globals.css` and `frontend/tailwind.config.js`.

## Tests and runtime verification

All four submodules include Vitest + RTL unit/component tests, API contract tests, hook/util tests, standalone MSW harnesses, and strict disposable `tsc --noEmit` verification. Live browser E2E uses Python Selenium under `backend-selenium/` (former frontend Playwright `public_auth_e2e/` was removed in Selenium-only cleanup). Static/offline checks are green (`91` module tests + host `api.test.ts`); live browser/server verification against running `:3000` and `:4000` services remains deferred and is tracked honestly in `RE_AUDIT_CHECKLIST_RESULT.md`.
