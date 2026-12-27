---
feature: "manager_navigation_navigation"
owner_role: "manager"
module_version: 2
api_contract_source: "verified-1to1-backend-controller"
last_verified_date: "2026-12-27"
last_verified_commit: "HEAD"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live PG verified; browser E2E DEFERRED_TO_HOST_RUNTIME)"
---

# manager_navigation_navigation — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
Owns the authenticated Manager portal chrome: collapsible sidebar navigation (37 canonical route links), header branch pill, theme toggle, header notifications popover, account menu with logout confirmation modal, portal feature entitlement route gate, and shell error boundary. Non-scope: business CRUD persistence, authentication server issuance, and notification authoring.

### Approved External Dependencies (≤ 7)
- `@/lib/api`, `@/lib/logger`, `@/lib/display_value`, `@/lib/auth`, `@/lib/browserStorage`, `@/lib/toast`, `@/components/ThemeToggle`.

## 2. Screen Inventory & Component Responsibility Map
- `components/ManagerNavigationNavigationRoute.tsx` — Shell frame & entitlement route gate.
- `components/ManagerNavigationNavigationSidebar.tsx` — Collapsible sidebar + mobile focus-trap drawer.
- `components/ManagerNavigationSidebarNavSection.tsx` — Expandable nav group & links with lock badge.
- `components/ManagerNavigationSidebarSearch.tsx` — Local nav filter input + collapsed search toggle.
- `components/ManagerNavigationNavigationHeader.tsx` — Header bar, branch pill, notifications, profile menu.
- `components/ManagerNavigationNotificationsPopover.tsx` — Keyboard-accessible notifications menu w/ locale date formatting.
- `components/ManagerNavigationSidebarLogoutModal.tsx` — Portaled logout confirm modal w/ focus trap, spinner, query cache purge.
- `components/ManagerNavigationFeatureFallback.tsx` — Semantic fallback for `LOCKED` / `HIDDEN` / suspended / expired modules.
- `components/ManagerNavigationShellErrorBoundary.tsx` — React error boundary for shell render crashes.

## 3. Navigation Contract & User Flows
- Consumes `_ROUTES` exports strictly from owning leaf `config/*.url_config.ts` files (`37` unique `/frontend_manager/...` destinations).
- `group_operations` display label updated from vague `"Operations"` to self-evident `"Attendance"` / `"उपस्थिति"`.

## 4. API Contract & UI Data Requirements (5/5 Verified 1:1 Ownership)
1. `GET /api/v1/manager/navigation/notifications` (`fetchManagerHeaderNotifications`)
2. `PATCH /api/v1/manager/navigation/notifications/:id/read` (`markManagerHeaderNotificationRead`, `Idempotency-Key`)
3. `POST /api/v1/manager/navigation/notifications/clear-all` (`markAllManagerHeaderNotificationsRead`, `Idempotency-Key`)
4. `GET /api/v1/manager/navigation/profile` (`fetchManagerHeaderProfile`)
5. `GET /api/v1/manager/navigation/entitlements` (`fetchManagerFeatureEntitlements`)

## 5. Query Key Registry & Server State
- `api/manager_navigation_navigation.query_keys.ts` exports `all`, `lists`, `notifications`, `profile`, `entitlements` scoped by `tenantId`, `branchId`, `userId`.

## 6. Mutation Inventory & Lifecycle Operations
- `markManagerHeaderNotificationRead` & `markAllManagerHeaderNotificationsRead` reuse ref-backed UUIDv4 `Idempotency-Key` on retry and invalidate only `.notifications(tenantScope)`.

## 7. Permissions and Role Rules
- Sidebar visibility and fallback card are UX controls only; server enforces `JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementService`, and `role_user_assignments` (`branch_ref_id` + `ACTIVE` user status).

## 8. State Ownership & Architecture Flow
- Server state: TanStack Query v5 (`useManagerFeatureEntitlements`, `useManagerNavigationSessionProfile`, `useManagerNavigationNotifications`).
- Transient UI state: local `useState` / `useRef` (sidebar collapse, mobile drawer, open popovers, logout modal).

## 9. Offline, Loading, Empty, and Error States
- Entitlements gate: loading skeleton (`manager-entitlements-loading`) & retryable error (`manager-entitlements-error`).
- Notifications popover: loading, retryable error, empty, and active states.
- Thrown `ApiResponseError` status/errorCode mapped via `getNavErrorKey()` to localized EN/HI error keys.

## 10. Security and PII Rules
- Logout awaits `revokeSessionBestEffort('manager')` (2s cap), runs `queryClient.clear()`, `clearAuthState('manager')`, and redirects to `/auth/login`. Zero business entities persisted in `localStorage`.

## 11. Accessibility Requirements
- Mobile drawer & logout modal trap focus, close on Escape, restore focus. Profile & notifications menus expose `role="menu"` / `role="menuitem"` and Escape focus return.

## 12. Background Tasks & Realtime Events
- One-shot focus timer (`focusTimerRef`) cleared on unmount; no polling workers.

## 13. Feature Flags & Tenant Settings
- Portal entitlements drive `VISIBLE` / `LOCKED` / `HIDDEN` states fail-closed.

## 14. Cache Invalidation & Consistency
- Mark-read / clear-all update and invalidate only `notifications(tenantScope)` (no unnecessary `entitlements` refetch).
- Client scope hydration gates `useManagerFeatureEntitlements`, `useManagerNavigationSessionProfile`, and header notifications to eliminate duplicate pre-mount fetches.

## 15. Migration, Rollback & Edge Cases
- Shared legacy `.mgr-*` CSS rules inside `ManagerNavigationNavigationManager_navigation.css` are preserved carefully to avoid regressing `U02–U38`; `.mgr-input` border updated to `--color-border-input` and `.mgr-text-primary` to `--color-primary-text`.

## 16. Test Coverage Map & Quality Gates
- 7 Vitest suites (`31` tests): contract, MSW handlers (5/5 endpoints), entitlements, route gate, logout modal, sidebar, header (incl. `ApiResponseError(403)` toast & ISO date format regression).

## 17. Architecture Exceptions (ADRs)
- `ManagerNavigationNavigationManager_navigation.css`: shared legacy `.mgr-*` stylesheet kept intact pending full role-wide visual CSS migration (`.mgr-*` classes consumed by `U02–U38`).
- Existing camelCase/PascalCase module filenames (`ManagerFeatureModuleMap.ts`, `ManagerNavigationNavigationConstants.ts`, `manager_navigation_navigation_domain_{en,hi}.json`) preserved to avoid breaking host imports/merged locale keys.

## 18. Known Contract Gaps & Bug Log
- Live browser Playwright/Selenium execution remains `DEFERRED_TO_HOST_RUNTIME`.

## 19. Rule Compliance Checklist
- [x] Zero barrel files, zero relative imports, zero `any`, zero `console.*`
- [x] `5/5` 1:1 backend endpoints matched in `url_config.ts` and MSW handlers
- [x] TanStack Query v5 + Zod validation on all 3 GET endpoints (`notifications`, `profile`, `entitlements`)
- [x] `bg-overlay-backdrop` (zero `bg-page/80`), `Loader2` + `min-w-28` logout spinner, `date-fns` localized ISO formatting, `ms-auto`, `size={18} strokeWidth={2}`
- [x] EN/HI locale parity (`group_operations` → `"Attendance"` / `"उपस्थिति"`, HI `role_badge_manager` → `"प्रबंधक"`)

## 20. Standalone Run, Mock & Test Harness
- `mocks/scenarios/manager_navigation_navigation.scenarios.ts` (5 canonical scenarios, `StatusCodes.*`, ISO `createdAt`).
- `mocks/manager_navigation_navigation_handlers/ManagerNavigationNavigationHandlers.ts` (5/5 endpoints).
- Run: `npx vitest run src/app/frontend_manager/manager_navigation/navigation/tests`

## 21. Module Portability & Host Integration Guide
- Import prefix: `@/app/frontend_manager/manager_navigation/navigation/`.
- Host contracts declared in `contracts/host-stubs.d.ts`.

## 22. Deliverables & Version History
- `v2.0.0` (`2026-12-27`): Fixed `ApiResponseError` catch metadata drop, duplicate pre-mount `'active-tenant'` fetches, over-invalidation on notifications read, added Zod profile validation, `@/lib/toast`, `bg-overlay-backdrop`, logout spinner, `date-fns` localized timestamps, `nav_monthly_history` badge, `ms-auto`, icon sizing, `group_operations` rename (`"Attendance"`/`"उपस्थिति"`), HI `role_badge_manager`, 5th MSW endpoint (`ENTITLEMENTS`), extracted inline types to `types/`, updated docs.
