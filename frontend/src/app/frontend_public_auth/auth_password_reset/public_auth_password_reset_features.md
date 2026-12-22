---
module: public_auth_password_reset
role: public_auth
domain: public_auth
submodule: auth_password_reset
route: /frontend_public_auth/auth_password_reset
public_route_rewrite: /auth/reset-password
api_endpoint: POST /api/auth/reset-password
backend_owner: PublicAuthPasswordResetCommandController (POST /auth/reset-password)
status: source_repaired_runtime_deferred
last_verified: 2026-12-21
---

# Public Auth Password Reset — Feature Contract (22 Canonical Sections)

## 1. Purpose
Provide an autonomous public password-reset flow with the 6-digit OTP input, password confirmation, and strength hint.

## 2. User Stories
A visitor enters a 6-digit OTP, chooses and confirms a new password, and submits `{ otp, newPassword }`.

## 3. UI Data Requirements
Visible 6-slot OTP synchronized with hidden aggregate field `otp`, `newPassword`, and client-only `confirmPassword`.

## 4. API Contract
- **Endpoint:** `POST /api/auth/reset-password` (rewritten by Next.js to backend `POST /auth/reset-password`, `@Public()`).
- **Headers:** `Content-Type: application/json`, `Idempotency-Key: <UUIDv4>`.
- **Request DTO (`PublicAuthPasswordResetRequestDto`):** `{ otp: 6 digits, newPassword: 8-128 chars (upper + digit) }`; optional backend `identity` preserved as omitted per frozen module contract; `confirmPassword` is client-only and NEVER sent.
- **Response DTO (`PublicAuthPasswordResetResponseDto`):** `{ userId, sessionsRevoked, idempotencyKey }`.
- **Error codes mapped safely:** `AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED`, `AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED`, `AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT`, `AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE` (503), `RATE_LIMIT.REQUEST.EXCEEDED` (and legacy `RATE_LIMIT.TOO_MANY_REQUESTS`, 429).

## 5. Permissions
Public unauthenticated endpoint (`@Public()` on `PublicAuthPasswordResetCommandController`). Server revokes active sessions on success.

## 6. State
React Hook Form owns request fields; TanStack Query v5 `useMutation` (`isPending`) owns request lifecycle; `PublicAuthPasswordResetOtpInput` owns digit focus/paste; `usePublicAuthPasswordResetUnsavedGuard` owns dirty-exit confirmation.

## 7. Validation
Zod validates 6 numeric digits, password complexity + `.max(128)`, and confirmation match. Invalid submit triggers `focusFirstInvalidFieldInForm()`.

## 8. Error Handling
Configuration, connection, malformed response, OTP invalid/expired, attempts exceeded, idempotency conflict, `DATABASE_UNAVAILABLE`, and `RATE_LIMIT.REQUEST.EXCEEDED` map to localized EN/HI safe messages. Raw server prose is never rendered.

## 9. Accessibility
Programmatic labels, `sr-only` required markers, shared OTP `aria-invalid`/`aria-describedby`, paste/arrow/backspace navigation, 44×44px password toggles, 44px `Request a new code` link (`min-h-11`), Escape-dismissible leave dialog with 2-button Tab/Shift+Tab focus trap and trigger focus restore, WCAG AA `-text` + `border-border-input` + `ring-focus-ring` tokens, and `motion-safe:` transitions.

## 10. Security and Privacy
Never puts OTP/password values in URLs, browser storage, or logs. Never verifies OTP locally.

## 11. Loading
`loading.tsx` matches reset card layout (`bg-skeleton-base`, `motion-safe:animate-pulse`). Pending state disables OTP slots, password fields, toggles, and shows `Loader2` (`min-w-44`).

## 12. Empty State
No list empty state applies; empty OTP/password triggers inline validation errors.

## 13. Success State
`PublicAuthPasswordResetSuccessView` shows completion status with `Back to login` link (`/auth/login`).

## 14. Offline Mock Scenarios
MSW handlers target `/api/auth/reset-password` with 10 envelope-symmetric scenarios: `ACTIVE_RECORDS`, `EMPTY_DATA`, `VALIDATION_400`, `UNAUTHORIZED_401`, `OTP_ATTEMPTS_EXCEEDED_401`, `CONFLICT_409`, `RATE_LIMITED_429`, `SERVER_500_ERROR`, `DATABASE_UNAVAILABLE_503`, `NETWORK_TIMEOUT`.

## 15. API Boundary
`config/public_auth_password_reset.url_config.ts` exports only `PUBLIC_AUTH_PASSWORD_RESET_ROUTES` and `PUBLIC_AUTH_PASSWORD_RESET_API` (`as const`). Error codes and shared UI IDs live in `constants/public_auth_password_reset.constants.ts`.

## 16. Testing
- `tests/public_auth_password_reset.api.test.ts` (6 tests): payload, strict UUIDv4 check, malformed envelope, safe validation errors, backend errorCodes (`RATE_LIMIT.REQUEST.EXCEEDED`, `DATABASE_UNAVAILABLE`, `OTP_INVALID_OR_EXPIRED`, `OTP_ATTEMPTS_EXCEEDED`, `IDEMPOTENCY_CONFLICT`, 500), connection failure.
- `tests/PublicAuthPasswordResetPage.test.tsx` (11 tests): URL guard, no demo-fill, EN↔HI render check, leave dialog Tab/Shift+Tab focus trap + Escape focus restore, `border-border-input`/`min-h-11`/320px-safe padding/`ErrorBoundary` Retry regression, required + DTO maxLength 128, OTP sync/paste/arrow/backspace, OTP aria errors + first-invalid focus, pending lock + retry.
- `tests/public_auth_password_reset_hooks_and_utils.test.ts` (4 tests): idempotency key reuse/rotation, mutation + safe error extraction, Zod schema validation (OTP, complexity, max 128, mismatch), and endpoint URL guard.

## 17. Localization
EN & HI fragments live under `locales/public_auth_{en,hi}.json` under root namespace `AUTH` (merged by host `src/lib/i18n.ts`). Hardcoded `"LibraryOS"` replaced with `t('BRAND')`.

## 18. Responsive Behavior
Mobile-first Tailwind layout, `overflow-x-clip`, `p-2 sm:p-8` outer / `px-2 py-6 sm:p-8` card padding so six 44×44px OTP slots (`284px` total) fit cleanly at `320px` without horizontal overflow, logical CSS (`ms-`, `pe-`, `end-`, `text-start`), stacked mobile leave buttons.

## 19. Theme Contract
See `public_auth_password_reset_theme_contract.md` (zero standalone CSS, zero `!important`, zero hardcoded hex/RGB).

## 20. Standalone Run, Mock & Test Harness
- Route: `/auth/reset-password` (maps to `/frontend_public_auth/auth_password_reset`)
- Tests: `npx vitest run src/app/frontend_public_auth/auth_password_reset`
- Harness: `tests/harness/bootstrap.ts` + `tests/harness/PublicAuthPasswordResetHarness.tsx` (includes EN↔HI toggle and all 10 MSW scenarios on `/api/auth/reset-password`).

## 21. Module Portability & Host Integration Guide
Copy `src/app/frontend_public_auth/auth_password_reset/` into a host Next.js App Router repo providing `@/*`, semantic Tailwind tokens, `next-intl` merged `AUTH` namespace, TanStack Query v5, RHF v7, Zod, Lucide, `http-status-codes`, and `/auth/reset-password` + `/api/auth/:path*` rewrites. Keep `contracts/host-stubs.d.ts` aligned 1:1 with host `src/lib/*` (5 declared core modules, ≤ 7 budget).

## 22. Deliverables & Version History
- `2026-12-21`: Canonicalized filenames (`public_auth_password_reset.{api,url_config,schemas,constants,types,utils}.ts`, `public_auth_password_reset.api.test.ts`), centralized all types in `types/`, trimmed unused stubs in `contracts/host-stubs.d.ts` (8 → 5 ≤ 7), fixed 320px OTP overflow (`p-2` / `px-2`), switched inputs/OTP/harness selects to `border-border-input` + `ring-focus-ring`, added `min-h-11` to `Request a new code` link, added 2-button Tab/Shift+Tab focus trap to leave dialog, cleaned confirm-password border ternary, added `tests/public_auth_password_reset_hooks_and_utils.test.ts`, expanded page regression tests (21 total unit tests). Runtime checks remain open until live servers (`:3000`, `:4000`) and host blockers (`src/lib/api.ts`, `src/i18n/request.ts`) are resolved.
- `2026-12-19`: Full Gates 1–10 audit & repair against backend `PublicAuthPasswordResetCommandController` & DTO. Removed duplicate sections 20–22, removed forbidden CSS file, split `BrandBanner` & `PasswordFields`, added section `ErrorBoundary` & `useUnsavedGuard`, fixed MSW `/api/auth/reset-password` path & `EMPTY_DATA` scenario, fixed `RATE_LIMIT.REQUEST.EXCEEDED` + `DATABASE_UNAVAILABLE`, enforced strict UUIDv4 check, added DTO `.max(128)`, first-invalid focus, Escape leave restore, and EN↔HI tests.
