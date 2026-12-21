---
module: public_auth_sign_in
role: public
domain: frontend_public_auth
route: /frontend_public_auth/auth_sign_in
public_route: /auth/login
api_endpoint: POST /api/auth/login
backend_controller: PublicAuthSignInCommandController
locale_root_key: AUTH
version: 1.3.0
status: source_repaired_runtime_deferred
---

# Public Auth Sign In — Feature Contract

## 1. Purpose
Provide the public sign-in experience for the `public_auth` domain as an autonomous route-level submodule supporting Super Admin, Admin, and Manager workspace navigation context.

## 2. User Stories
- A visitor can select a workspace role context (`superadmin`, `admin`, `manager`), enter email/identity and password, toggle password visibility, and submit credentials.
- A visitor returning from account registration (`?registered=1`) sees a localized confirmation banner.
- A visitor can navigate to forgot password (`/auth/forgot-password`), signup (`/auth/signup`), or open the WhatsApp enquiry link.
- Invalid or rejected submissions surface safe, localized field or banner errors and focus the topmost invalid control.

## 3. UI Data Requirements
The sign-in page consumes module-owned locale keys (`AUTH.*`), role options (`PUBLIC_AUTH_ROLE_IDS`), and backend session responses. Credentials must never be written to URL state, logs, or browser storage.

## 4. Frozen API Contract
- **Endpoint:** `POST /api/auth/login` (rewritten by `next.config.mjs` to backend `POST /auth/login` on `PublicAuthSignInCommandController`).
- **Config Owner:** `config/public_auth_sign_in.url_config.ts` exports only `PUBLIC_AUTH_SIGN_IN_ROUTES` and `PUBLIC_AUTH_SIGN_IN_API` (`as const`).
- **DTO Limits (`PublicAuthSignInRequestDto`):** `email` (`<=255`), `password` (`<=255`), `role` (`superadmin | admin | manager`).
- **ADR-2:** Host `src/lib/api.ts:110-126` returns raw `Response` for `/api/auth/*` routes; `public_auth_sign_in.api.ts` validates the parsed JSON with `z.discriminatedUnion('success', ...)`.

## 5. Permissions
Public sign-in is unauthenticated (`@Public()`). The role selector is navigation context only; server RBAC remains authoritative.

## 6. State
TanStack Query v5 (`usePublicAuthLoginMutation`) owns pending/error lifecycle and calls `persistAuthSession` + `queryClient.clear()` on authenticated success. React Hook Form v7 owns transient field state.

## 7. Validation
Localized Zod v3 schema (`createPublicAuthLoginSchema`) mirrors backend `maxLength=255` limits via `PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS`. `useForm` disables native `shouldFocusError` and invokes `focusFirstInvalidFieldInForm` in `setTimeout(..., 0)` on both client `onInvalid` and mapped server field errors.

## 8. Error Handling
Structured server error codes (`AUTH.SIGN_IN.{INVALID_CREDENTIALS,ACCOUNT_LOCKED,ACCOUNT_INACTIVE,ROLE_NOT_ASSIGNED,IDEMPOTENCY_CONFLICT,DATABASE_UNAVAILABLE}` plus `RATE_LIMIT.REQUEST.EXCEEDED` and legacy `RATE_LIMIT.TOO_MANY_REQUESTS`) map to safe localized copy using `StatusCodes`. Raw server prose is never rendered.

## 9. Accessibility
Semantic `<label>`, `aria-invalid`, `aria-describedby`, `role="alert"`, `role="status"`, `aria-pressed`, `min-h-11` (`44px`) touch targets on interactive controls, keyboard focus rings (`ring-border-focus`), logical CSS properties (`ms-*`, `pe-*`, `end-*`), and motion-safe transitions.

## 10. Security and Privacy
No credentials in URLs, logs, `localStorage`, or `sessionStorage`. No demo-fill buttons or prefilled credentials. Strict UUIDv4 `Idempotency-Key` generated per intent, cleared on value change, and rejected before transport if blank or invalid.

## 11. Loading
Submit button retains readable label (`LOGIN.submitting`) beside Lucide `Loader2` (`PublicAuthSignInLoader`), disables inputs/role tabs while pending, and displays a `z-30` `PublicAuthSignInBlockerOverlay` during post-login redirect.

## 12. Empty State
Not applicable to a credential entry form; empty submissions trigger localized Zod validation and focus the first invalid field.

## 13. Success State
On `success: true`, redirects to the role destination (`PUBLIC_AUTH_ROLE_REDIRECTS`) or forced password reset URL (`PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS`) when `mustChangePassword` is `true`, with a 1-second hard navigation fallback.

## 14. Offline Mock Scenarios
`mocks/scenarios/public_auth_sign_in.scenarios.ts` and `mocks/handlers/public_auth_sign_in.handlers.ts` expose 12 envelope-symmetric MSW v2 scenarios at `/api/auth/login` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `VALIDATION_400`, `UNAUTHORIZED_401`, `FORBIDDEN_ROLE_403`, `FORBIDDEN_INACTIVE_403`, `CONFLICT_409`, `LOCKED_429`, `RATE_LIMITED_429`, `SERVER_500_ERROR`, `DATABASE_UNAVAILABLE_503`, `NETWORK_TIMEOUT`).

## 15. API Boundary
No sibling imports, barrel files, or custom CSS. All endpoints pass through `requirePublicAuthEndpointPath` and `@/lib/api`.

## 16. Testing
- `tests/public_auth_sign_in.api.test.ts`: UUIDv4 guard, null-data replay, malformed envelope, field error preservation without raw copy leakage, all backend error codes, and transport rejection.
- `tests/PublicAuthSignInPage.test.tsx`: EN↔HI `NextIntlClientProvider` render (zero `MISSING_MESSAGE`), no demo-fill, `?registered=1` banner, `maxLength="255"`, empty-submit focus, role selection without prefill, password toggle, server field & root errors, pending lock & retry, single `<h1>`, non-clipped layout, native WhatsApp token, server-verified role redirect (`mustChangePassword`), and ErrorBoundary retry recovery.
- `tests/public_auth_sign_in_hooks_and_utils.test.ts`: `usePublicAuthIdempotencyKey` reuse/rotation, `usePublicAuthLoginMutation` server-role precedence & `queryClient.clear()`, Zod schema DTO limits/trimming, and `requirePublicAuthEndpointPath` security cases.
- Live Selenium E2E (`backend-selenium/`): `DEFERRED_TO_HOST_RUNTIME` until local backend/frontend servers run.

## 17. Localization
**ADR-1:** Module-owned `locales/public_auth_en.json` and `locales/public_auth_hi.json` retain root key `AUTH` for host `src/lib/i18n.ts` deep-merge compatibility. Keys include `VALIDATION.emailMax`, `VALIDATION.passwordMax`, and `errors.databaseUnavailable` with 100% EN/HI parity.

## 18. Responsive Behavior
Desktop split hero + form (`lg:w-7/12` / `lg:w-5/12`), mobile single-column card with branded header, `overflow-x-clip`, flexible wrapping footer links, and full touch-target sizing. Live 7-viewport visual verification is `DEFERRED_TO_HOST_RUNTIME`.

## 19. Theme Contract
See `public_auth_sign_in_theme_contract.md`. Legacy `PublicAuthSignInStyles.css` was deleted.

## 20. Standalone Run, Mock & Test Harness
- **Primary Route:** `/auth/login` → `/frontend_public_auth/auth_sign_in`
- **Unit / Component Tests:** `npx vitest run src/app/frontend_public_auth/auth_sign_in`
- **Standalone Harness:** `tests/harness/bootstrap.ts` + `tests/harness/PublicAuthSignInHarness.tsx` (includes `QueryClientProvider`, `NextIntlClientProvider` EN/HI switcher, and all 12 MSW scenarios)
- **Live Browser E2E:** Python Selenium under `backend-selenium/` (`DEFERRED_TO_HOST_RUNTIME`; former `public_auth_e2e/` removed)

## 21. Module Portability & Host Integration Guide
1. Copy `auth_sign_in/` under `src/app/frontend_public_auth/`.
2. Ensure `next.config.mjs` rewrites `/auth/login` → `/frontend_public_auth/auth_sign_in` and `/api/auth/:path*` → `${backendUrl}/auth/:path*`.
3. Provide host implementations matching `contracts/host-stubs.d.ts` (`@/lib/api`, `@/lib/auth`, `@/lib/env`, `@/lib/formValidationFocus`, `@/lib/logger`, `@/infrastructure/msw/browser`).
4. Merge `locales/public_auth_{en,hi}.json` into `next-intl` under root key `AUTH`.

## 22. Deliverables & Version History
- [x] Self-contained submodule with zero sibling/cross-role business imports
- [x] Strict Rule 11 URL config (`PUBLIC_AUTH_SIGN_IN_ROUTES` + `PUBLIC_AUTH_SIGN_IN_API`)
- [x] 12 envelope-symmetric MSW v2 scenarios + EN/HI standalone harness
- [x] Zero custom `.css`, zero raw hex/emojis, Lucide `size={18}` standardized icons
- [x] Strict UUIDv4 `Idempotency-Key` + `StatusCodes` + `z.discriminatedUnion`
- [ ] Live browser Selenium E2E, 7-viewport visual screenshots, and `next build` bundle metrics (`DEFERRED_TO_HOST_RUNTIME`)

| Version | Date | Author / Agent | Changes |
|---|---|---|---|
| v1.1.0 | 2026-12-07 | AI Architect | Removed client token/cookie forging, added MSW scenarios/handlers and standalone harness |
| v1.2.0 | 2026-12-19 | Antigravity Audit | Deleted `PublicAuthSignInStyles.css`, migrated to semantic tokens & Lucide icons, aligned DTO `maxLength=255`, fixed `RATE_LIMIT.REQUEST.EXCEEDED` & `DATABASE_UNAVAILABLE` mapping, added `ErrorBoundary`, `BlockerOverlay`, strict UUIDv4 check, invalid-submit focus, EN/HI tests, and 12 MSW scenarios |
| v1.3.0 | 2026-12-21 | Antigravity Audit | Renamed domain to `frontend_public_auth/`, standardized canonical filenames (`api/`, `config/`, `constants/`, `schemas/`, `types/`, `utils/`, `tests/`), centralized props/types in `types/`, added missing host tokens (`--color-border-input`, `--color-social-whatsapp`, `focus-ring`), removed `lg:overflow-hidden` clip, ensured single visible `<h1>`, used `bg-social-whatsapp text-on-primary` & `min-h-11` link tap targets, removed role-label `truncate`, used server-verified role on persist & redirect, aligned `VALIDATION.email*` copy, trimmed unused host stubs (6 <= 7), replaced `min-h-[50vh]`, and added hooks/utils unit tests |
