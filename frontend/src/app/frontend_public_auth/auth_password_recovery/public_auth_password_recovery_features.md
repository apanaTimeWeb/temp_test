---
module: public_auth_password_recovery
role: public
domain: frontend_public_auth
submodule: auth_password_recovery
route: /frontend_public_auth/auth_password_recovery
public_route_rewrite: /auth/forgot-password
api_endpoint: POST /api/auth/forgot-password
backend_owner: PublicAuthPasswordRecoveryCommandController (POST /auth/forgot-password)
status: source_repaired_runtime_deferred
last_verified: 2026-12-21
---

# Public Auth Password Recovery — Feature Contract (22 Canonical Sections)

## 1. Purpose
Provide an autonomous, enumeration-safe public password-recovery request route submitting only `{ identity }` to `POST /api/auth/forgot-password`.

## 2. User Stories
A visitor submits their registered email or phone and receives safe, generic confirmation feedback without revealing account existence or delivery status.

## 3. UI Data Requirements
Single required input: `identity` (max 255 chars mirroring `PublicAuthPasswordRecoveryRequestDto`). No account lookup result is exposed.

## 4. API Contract
- **Endpoint:** `POST /api/auth/forgot-password` (rewritten by Next.js to backend `POST /auth/forgot-password`, `@Public()`).
- **Headers:** `Content-Type: application/json`, `Idempotency-Key: <UUIDv4>`.
- **Request DTO (`PublicAuthPasswordRecoveryRequestDto`):** `{ identity: string }` (`@IsString() @IsNotEmpty() @MaxLength(255)`).
- **Response DTO (`PublicAuthPasswordRecoveryResponseDto`):** `{ accepted: boolean, idempotencyKey: string | null }`.
- **Error codes mapped safely:** `AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT`, `AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE` (503), `RATE_LIMIT.REQUEST.EXCEEDED` (and legacy `RATE_LIMIT.TOO_MANY_REQUESTS`, 429).

## 5. Permissions
Public unauthenticated endpoint (`@Public()` on `PublicAuthPasswordRecoveryCommandController`). Does not establish a session.

## 6. State
React Hook Form owns transient input; TanStack Query v5 `useMutation` (`isPending`) owns request lifecycle; `usePublicAuthPasswordRecoveryUnsavedGuard` owns dirty-exit confirmation.

## 7. Validation
Zod schema requires non-blank `identity` with `.max(255)` mirroring backend DTO. Invalid submit triggers `focusFirstInvalidFieldInForm()`.

## 8. Error Handling
Configuration, connection, malformed response, `DATABASE_UNAVAILABLE`, `IDEMPOTENCY_CONFLICT`, and `RATE_LIMIT.REQUEST.EXCEEDED` map to localized EN/HI safe messages. Raw server prose is never rendered.

## 9. Accessibility
Programmatic `<label>`, `sr-only` required marker, `aria-invalid`, `aria-describedby`, `role="alert"`, `role="status"` confirmation region, Escape-dismissible leave dialog with focus restore, ≥44×44px controls, WCAG AA `-text` tokens, and `motion-safe:` transitions.

## 10. Security and Privacy
Never puts `identity` in URL state, browser storage, or logs. Fixtures use `.invalid` synthetic addresses. Anti-enumeration copy preserved verbatim.

## 11. Loading
`loading.tsx` matches card layout (`bg-skeleton-base`, `motion-safe:animate-pulse`). Submit button disables when busy and shows `Loader2` spinner (`min-w-44`).

## 12. Empty State
No list empty state applies; empty identity triggers inline validation error.

## 13. Success State
Enumeration-safe accepted state with `Continue to password reset` link (`/auth/reset-password`).

## 14. Offline Mock Scenarios
MSW handlers target `/api/auth/forgot-password` with 9 envelope-symmetric scenarios: `ACTIVE_RECORDS`, `EMPTY_DATA`, `VALIDATION_400`, `UNAUTHORIZED_401`, `CONFLICT_409`, `RATE_LIMITED_429`, `SERVER_500_ERROR`, `DATABASE_UNAVAILABLE_503`, `NETWORK_TIMEOUT`.

## 15. API Boundary
`config/public_auth_password_recovery.url_config.ts` exports only `PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES` and `PUBLIC_AUTH_PASSWORD_RECOVERY_API` (`as const`).

## 16. Testing
- `tests/public_auth_password_recovery.api.test.ts` (6 tests): payload, strict UUIDv4 check, malformed envelope, field validation isolation, backend error codes (`RATE_LIMIT.REQUEST.EXCEEDED`, `DATABASE_UNAVAILABLE`, `IDEMPOTENCY_CONFLICT`, 500), connection failure.
- `tests/PublicAuthPasswordRecoveryPage.test.tsx` (8 tests): URL guard, no demo-fill, EN↔HI render check, validation + first-invalid focus + Tab-trap/Escape leave focus restore, DTO maxLength 255, enumeration-safe submit, retry preservation, `border-border-input`, and ErrorBoundary retry.
- `tests/public_auth_password_recovery_hooks_and_utils.test.ts` (4 tests): idempotency key reuse/rotation, mutation hook & safe error extraction, Zod DTO bounds/trim, and URL guard rejections.

## 17. Localization
EN & HI fragments live under `locales/public_auth_{en,hi}.json` under root namespace `AUTH` (merged by host `src/lib/i18n.ts`). Hardcoded `"LibraryOS"` replaced with `t('BRAND')`.

## 18. Responsive Behavior
Mobile-first Tailwind layout, `overflow-x-clip`, logical CSS (`ms-`, `text-start`), stacked mobile leave buttons.

## 19. Theme Contract
See `public_auth_password_recovery_theme_contract.md` (zero standalone CSS, zero `!important`, zero hardcoded hex/RGB).

## 20. Standalone Run, Mock & Test Harness
- Route: `/auth/forgot-password` (maps to `/frontend_public_auth/auth_password_recovery`)
- Tests: `npx vitest run src/app/frontend_public_auth/auth_password_recovery`
- Harness: `tests/harness/bootstrap.ts` + `tests/harness/PublicAuthPasswordRecoveryHarness.tsx` (includes EN↔HI toggle and 9 MSW scenarios on `/api/auth/forgot-password`).

## 21. Module Portability & Host Integration Guide
Copy `src/app/frontend_public_auth/auth_password_recovery/` into a host Next.js App Router repo providing `@/*`, semantic Tailwind tokens, `next-intl` merged `AUTH` namespace, TanStack Query v5, RHF v7, Zod, Lucide, `http-status-codes`, and `/auth/forgot-password` + `/api/auth/:path*` rewrites. Keep `contracts/host-stubs.d.ts` aligned 1:1 with host `src/lib/*`.

## 22. Deliverables & Version History
- `2026-12-19`: Full Gates 1–10 audit & repair against backend `PublicAuthPasswordRecoveryCommandController` & DTO. Removed duplicate sections 20–22, removed forbidden CSS file, fixed MSW `/api/auth/forgot-password` path, fixed `RATE_LIMIT.REQUEST.EXCEEDED` + `DATABASE_UNAVAILABLE`, enforced strict UUIDv4 idempotency check, added DTO `.max(255)`, first-invalid focus, Escape leave guard, section ErrorBoundary, and EN↔HI tests.
- `2026-12-21`: Standardized canonical `snake_case` filenames (`api/`, `config/`, `constants/`, `schemas/`, `types/`, `utils/`, `tests/`), centralized types in `types/`, moved error codes to `constants/`, switched inputs to `border-border-input` + `ring-focus-ring`, added Tab focus trap to leave dialog, trimmed unused host stubs (`8 → 5 <= 7`), and added hooks/schema/utils/ErrorBoundary unit tests.
