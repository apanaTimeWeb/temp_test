---
module: public_auth_registration
role: public
domain: frontend_public_auth
submodule: auth_account_registration
route: /frontend_public_auth/auth_account_registration
public_route_rewrite: /auth/signup
api_endpoint: POST /api/auth/signup
backend_owner: PublicAuthAccountRegistrationCommandController (POST /auth/signup)
status: source_repaired_runtime_deferred
last_verified: 2026-12-21
---

# Public Auth Account Registration — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
- **In Scope:** Public library-owner account registration UI, client RHF + Zod validation mirrored from `PublicAuthRegistrationRequestDto`, UUIDv4 idempotency lifecycle, localized EN/HI copy, standalone MSW scenarios & harness, unit/component regression tests, and route-segment `loading.tsx`/`error.tsx`/`not-found.tsx`.
- **Non-Scope:** Login, password recovery, password reset, server session establishment, and RBAC provisioning (owned by sibling submodules and backend).
- **Approved External Dependencies & Expected Host Contract:**
  - `@/lib/api` (`apiFetch` returning `Response` for `/api/auth/*` routes per `src/lib/api.ts:110-126`)
  - `@/lib/env` (`getPublicAuthRuntimeConfig`)
  - `@/lib/formValidationFocus` (`focusFirstInvalidFieldInForm`)
  - `@/lib/logger` (`logger.error` in section Error Boundary)
  - Host `next.config.mjs` rewrites `/auth/signup` → `/frontend_public_auth/auth_account_registration` and `/api/auth/:path*` → `${backendUrl}/auth/:path*`.
  - Host `src/lib/i18n.ts` merges `locales/public_auth_{en,hi}.json` into the `AUTH` namespace.

## 2. Screen Inventory & Component Responsibility Map
- `page.tsx`: Thin Server route entry mounting `PublicAuthRegistrationPage`.
- `loading.tsx`: Layout-matching skeleton card (`bg-skeleton-base`, `motion-safe:animate-pulse`).
- `error.tsx`: Route-segment client error boundary with Retry button (`reset()`).
- `not-found.tsx`: Branded localized 404 linking to `PUBLIC_AUTH_REGISTRATION_ROUTES.login`.
- `components/PublicAuthRegistrationPage.tsx`: Page layout, RHF + Zod wiring, first-invalid focus, unsaved guard, submit orchestration.
- `components/PublicAuthRegistrationBrandBanner.tsx`: Localized brand logo & tagline banner (one primary component).
- `components/PublicAuthRegistrationHeader.tsx`: Card title & subtitle header (one primary component).
- `components/PublicAuthRegistrationForm.tsx`: Form container for owner, library, email, phone fields, server alert, and submit button.
- `components/PublicAuthRegistrationPasswordFields.tsx`: Password & confirm-password inputs with 44×44px visibility toggles and strength meter.
- `components/PublicAuthRegistrationPasswordStrengthMeter.tsx`: Accessible 4-segment password hint progressbar.
- `components/PublicAuthRegistrationErrorBoundary.tsx`: Section-level Error Boundary isolating form render failures.

## 3. Navigation Contract & User Flows
- Entry: `/auth/signup` (rewritten to `/frontend_public_auth/auth_account_registration`).
- Back to login link: `/auth/login` (guarded by leave dialog when `isDirty` is true).
- Post-success redirect: `router.replace('/auth/login?registered=1')` after `clearKey()`.
- `PUBLIC_AUTH_REGISTRATION_ROUTES` & `PUBLIC_AUTH_REGISTRATION_API` live exclusively in `config/public_auth_registration.url_config.ts`.

## 4. API Contract & UI Data Requirements
- **Endpoint:** `POST /api/auth/signup` (rewritten by Next.js to backend `POST /auth/signup`, `@Public()`).
- **Headers:** `Content-Type: application/json`, `Idempotency-Key: <UUIDv4>`.
- **Request DTO (`PublicAuthRegistrationRequestDto`):**
  - `ownerName`: string, 2–120 chars (required)
  - `libraryName`: string, 2–160 chars (required)
  - `email`: valid email, max 255 chars (required)
  - `phone`: `/^\+91\s?\d{10}$/`, max 15 chars input (required)
  - `password`: string, 8–128 chars, ≥1 uppercase, ≥1 digit (required)
  - `confirmPassword`: client-only, NEVER transmitted in API body.
- **Response DTO (`PublicAuthRegistrationResponseDto`):** `registrationId`, `userId`, `ownerName`, `libraryName`, `email`, `phone`, `status` (`PENDING_WIZARD | COMPLETED | CANCELLED`), `idempotencyKey`, `createdAt`.
- **Error codes mapped safely:** `AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED`, `AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED`, `AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT`, `AUTH.REGISTRATION.DATABASE_UNAVAILABLE` (503), `RATE_LIMIT.REQUEST.EXCEEDED` (and legacy `RATE_LIMIT.TOO_MANY_REQUESTS`, 429).

## 5. Query Key Registry & Server State
- Read queries: None (public create-only flow).
- Mutation key: `['public-auth-registration', 'create']` via TanStack Query v5 (`isPending`).

## 6. Mutation Inventory & Lifecycle Operations
- `createPublicAuthRegistration(payload, idempotencyKey)` → `usePublicAuthRegistrationMutation`.
- No optimistic updates (account creation is server-authoritative).

## 7. Permissions and Role Rules
- Public unauthenticated endpoint (`@Public()` on `PublicAuthAccountRegistrationCommandController`).
- Server-side provisioning enforces default `ADMIN` actor role assignment inside DB transaction; client never supplies role.

## 8. State Ownership & Architecture Flow
`page.tsx` → `PublicAuthRegistrationPage` → `usePublicAuthRegistrationMutation` / `usePublicAuthRegistrationIdempotencyKey` / `usePublicAuthRegistrationUnsavedGuard` → `createPublicAuthRegistration` → `apiFetch`.

## 9. Offline, Loading, Empty, and Error States
- Loading: `loading.tsx` skeleton + disabled busy form + `Loader2` button spinner (`min-w-44`).
- Empty: N/A (create form with clean empty defaults — zero prefilled demo values).
- Error: Field-level inline alerts (`aria-invalid`, `role="alert"`), form-level `root.server` alert, section ErrorBoundary, and route-level `error.tsx`.
- Offline/Connection: Mapped to localized `AUTH.errors.connection`.

## 10. Security and PII Rules
- Passwords, email, phone never logged or stored in browser storage/URLs.
- `confirmPassword` stripped before transport.
- Raw backend error prose never rendered; only localized copy mapped from structured `errorCode` / status.
- Strict UUIDv4 validation before transport.

## 11. Accessibility Requirements
- Programmatic `<label>` + `sr-only` required text on all 6 fields.
- `aria-invalid`, `aria-describedby`, `role="alert"` on errors.
- First-invalid field scroll & focus on invalid submit and mapped server validation errors.
- Password toggle buttons: `min-h-11 min-w-11` (≥44×44px), `aria-pressed`, localized `aria-label`, Lucide `size={18} strokeWidth={2}`.
- Leave confirmation dialog: `role="alertdialog"`, `Escape` closes and restores focus to trigger link, `min-h-11` buttons.
- WCAG AA text tokens (`text-danger-text`, `text-warning-text`, `text-info-text`, `text-success-text`, `text-text-primary`, `text-text-secondary`).

## 12. Background Tasks & Realtime Events
None.

## 13. Feature Flags & Tenant Settings
None. Demo-fill control is absent from source (verified by test).

## 14. Cache Invalidation & Consistency
No read cache owned by this submodule. Idempotency key resets on form edit and after success; reused on unchanged retry.

## 15. Migration, Rollback & Edge Cases
- Host `src/lib/api.ts` returns raw `Response` for `/api/auth/*` routes (`CONTRACT_CONFLICT` vs generic `ApiResponse<T>` return — handled safely inside `createPublicAuthRegistration` with Zod envelope validation).
- Host `src/lib/i18n.ts` expects `locales/public_auth_{en,hi}.json` under root key `AUTH`.

## 16. Test Coverage Map & Quality Gates
- `tests/public_auth_registration.api.test.ts`: 7 tests covering payload, UUIDv4 guard, replay null data, malformed envelope, safe field validation, structured backend error codes (`RATE_LIMIT.REQUEST.EXCEEDED`, `DATABASE_UNAVAILABLE`, `EMAIL_ALREADY_REGISTERED`, 500), and connection failure.
- `tests/PublicAuthRegistrationPage.test.tsx`: 9 tests covering URL guard, no demo-fill, EN↔HI rendering, phone sanitization (incl. hyphens) + Escape/Tab-trap leave dialog focus restore, DTO max lengths, first-invalid focus, password toggle + accessible meter classes, pending lock/retry flow, `border-border-input`, `min-h-11` login link, and ErrorBoundary retry.
- `tests/public_auth_registration_hooks_and_utils.test.ts`: 4 tests covering idempotency key reuse/rotation, mutation hook & safe error extraction, 6-field Zod schema DTO bounds/regex, and URL guard rejections.

## 17. Architecture Exceptions (ADRs)
- **ADR-1 (Locale filename & namespace):** Retains `locales/public_auth_{en,hi}.json` under root key `AUTH` to preserve host `src/lib/i18n.ts` contract without modifying unrelated host/sibling code.
- **ADR-2 (`apiFetch` raw Response):** Host `src/lib/api.ts` special-cases `/api/auth/*` to return raw `Response`; validated safely via `z.discriminatedUnion('success', ...)`.

## 18. Known Contract Gaps & Bug Log
- Closed: MSW handlers & harness previously pointed to `/api/v1/auth/signup` instead of `/api/auth/signup`.
- Closed: `RATE_LIMIT.REQUEST.EXCEEDED` and `AUTH.REGISTRATION.DATABASE_UNAVAILABLE` were unmapped.
- Closed: Forbidden standalone `PublicAuthRegistrationStyles.css` with `!important` removed; replaced with pure Tailwind semantic tokens.
- Closed: Contrast-failing `text-primary`/`text-secondary`/`text-danger`/`text-success` tokens replaced.
- Closed: Hardcoded `"LibraryOS"` replaced with `t('BRAND')`.
- Closed: Dual component export split into `PublicAuthRegistrationBrandBanner.tsx` and `PublicAuthRegistrationHeader.tsx`.
- Open runtime note: Full live browser Playwright E2E against running backend (`DEFERRED_TO_HOST_RUNTIME` — backend/frontend servers not running in this session).

## 19. Rule Compliance Checklist
- Rule 11 URL config (`_ROUTES` + `_API` `as const`): Compliant.
- Rule 32 zero barrel files: Compliant.
- Rule 36 zero hardcoded colors / standalone CSS / `!important`: Compliant.
- Rule 59 `ApiResponse<T>` Zod discriminated union: Compliant.
- Rule 63 zero cross-module imports: Compliant.
- Rule 65 DTO max lengths & phone sanitization: Compliant.
- Rule 79 unsaved changes guard + Escape restore: Compliant.
- Rule 83 UUIDv4 idempotency lifecycle: Compliant.

## 20. Standalone Run, Mock & Test Harness
- `tests/harness/bootstrap.ts` + `tests/harness/PublicAuthRegistrationHarness.tsx` (includes EN↔HI toggle and all 9 MSW scenarios on `/api/auth/signup`).
- Scenarios: `ACTIVE_RECORDS`, `EMPTY_DATA`, `VALIDATION_400`, `UNAUTHORIZED_401`, `CONFLICT_409`, `RATE_LIMITED_429`, `SERVER_500_ERROR`, `DATABASE_UNAVAILABLE_503`, `NETWORK_TIMEOUT`.
- Unit test command: `npx vitest run src/app/frontend_public_auth/auth_account_registration`.

## 21. Module Portability & Host Integration Guide
Copy `src/app/frontend_public_auth/auth_account_registration/` into a host Next.js App Router project providing `@/*` alias, Tailwind tokens in `globals.css`/`tailwind.config.js`, `next-intl` merged `AUTH` messages, `@tanstack/react-query`, `react-hook-form`, `zod`, `lucide-react`, `http-status-codes`, and rewrites `/auth/signup` + `/api/auth/:path*`. Keep `contracts/host-stubs.d.ts` aligned 1:1 with host `src/lib/*`.

## 22. Deliverables & Version History
- 2026-12-19: Full Gates 1–10 audit & additive repair completed against live backend `PublicAuthAccountRegistrationCommandController` & `PublicAuthRegistrationRequestDto`.
- 2026-12-21: Standardized canonical `snake_case` filenames (`api/`, `config/`, `constants/`, `schemas/`, `types/`, `utils/`, `tests/`), centralized props/types in `types/`, moved status enum & error codes to `constants/`, switched inputs to `border-border-input` + `ring-focus-ring`, stripped hyphens from phone input to match DTO regex, fixed `VALIDATION.emailRequired` EN/HI copy, added Tab focus trap to leave dialog, added `min-h-11` to login link, trimmed unused host stubs (`8 → 5 <= 7`), and added hooks/utils/ErrorBoundary tests.
