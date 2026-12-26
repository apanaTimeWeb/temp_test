---
feature: "admin_dashboard_overview"
owner_role: "admin"
module_version: 2
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "workspace-local"
documentation_status: "current"
portability_score: "8/8"
---

# Dashboard Overview — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

The `dashboard_overview` submodule is the executive multi-branch landing screen for the Admin portal (`frontend_admin/admin_dashboard/dashboard_overview`). Library Admins use it to monitor real-time active memberships, seat occupancy, revenue collections for selectable time horizons (`today`, `this_week`, `this_month`, `custom`), operational pulse alerts (open complaints, pending dues, expiring memberships, locker occupancy), and a sortable multi-branch benchmarking leaderboard. Admins can trigger manual central metric syncs and jump into primary operational workspaces (`members_directory`, `seats_matrix`, `finance_payments`, `accounts_daily_settlement`, `communication_complaints`, `finance_auto_suspend`, `staff_attendance`). It does NOT mutate any business record, create members/payments, or contain sibling business logic.

### Feature Ownership & System Context
- **Feature / Role Owner:** Library Admin / Owner (`ADMIN`, `LIBRARY_OWNER`)
- **Backend Microservice / Controller:** `AdminDashboardOverviewQueryController` (`GET /api/v1/admin/dashboard/overview`, `GET /api/v1/admin/dashboard/overview/branch-summary`)
- **Authoritative Database Tables (Read-Only):** `admin_members`, `admin_seats`, `admin_lockers`, `admin_payments`, `admin_expenses`, `admin_complaints`, `admin_enquiries`, `admin_notifications`, `admin_notification_reads`, `branches`, `admin_branch_settings`, `admin_staff`
- **Background / Queued Jobs:** None (purely synchronous read-only queries)

### Dependency Manifest
- **State Pattern:** TanStack Query v5 (server state) + URL Search Params (`range`, `from`, `to`)
- **Validation:** Zod v3 runtime response boundary validation (`schemas/admin_dashboard_overview.schemas.ts`)
- **Virtualization:** `@tanstack/react-virtual` (activates automatically for >50 branch rows)
- **Icons / i18n / Toast:** `lucide-react`, `next-intl`, `sonner`

### Approved External Dependencies & Expected Host Contract (<= 7 infra contracts)
1. `@/lib/api` — `apiFetch<T>(endpoint, options): Promise<T>`
2. `@/lib/apiSchema` — `ApiResponse<T>`, `ApiResponseError`
3. `@/lib/auth` — `getCurrentUser('admin')`
4. `@/lib/display_value` — `displayValue(value, fallback?)`
5. `@/lib/errorMonitoring` — `reportAdminError(error, context)`
6. `@/app/frontend_admin/lib/adminBranchContext` — `useAdminBranch()` (shell branch context)

Business Feature Dependencies: None (zero sibling imports).

## 2. Screen Inventory & Component Responsibility Map

| Feature / Screen | Route | What the User Can Do | Key Components | Main API Calls | Status |
|---|---|---|---|---|---|
| Executive Header & Quick Actions | `/admin/admin_dashboard/dashboard_overview` | View overview title, trigger central sync, navigate to Members / Seat Matrix / Finance / Settlement | `AdminDashboardOverviewMain.tsx` | `fetchAdminDashboardOverview()` | Active |
| Time Horizon Controls | `/admin/admin_dashboard/dashboard_overview` | Switch between Today, This Week, This Month, Custom Range with URL sync and invalid-range validation | `AdminDashboardOverviewMain.tsx` | `fetchAdminDashboardOverview()`, `fetchAdminDashboardBranchSummary()` | Active |
| Executive KPI Cards | `/admin/admin_dashboard/dashboard_overview` | View branches, active members, seat occupancy, and collections with loading skeleton | `AdminDashboardOverviewKpis.tsx` | `fetchAdminDashboardOverview()` | Active |
| Network Operations Pulse | `/admin/admin_dashboard/dashboard_overview` | Monitor open complaints, pending dues, expiring memberships, locker occupancy, and live sync status badge | `AdminDashboardOperationsPulse.tsx` | `fetchAdminDashboardOverview()` | Active |
| Branch Performance Leaderboard | `/admin/admin_dashboard/dashboard_overview` | Sort branches by name/occupancy/revenue/expenses/profit/renewal, view mobile card-stack or desktop table, retry on error, view empty state, virtualized >50 rows | `AdminDashboardBranchLeaderboard.tsx`, `AdminDashboardBranchLeaderboardRow.tsx` | `fetchAdminDashboardBranchSummary()` | Active |
| Section Error Isolation | All sections | Keep healthy sections usable when a single section encounters a runtime error | `AdminDashboardOverviewSectionErrorBoundary.tsx` | None | Active |
| Accessible Workspace Destinations & Disclosure | `/admin/admin_dashboard/dashboard_overview` | Screen-reader landmarks for primary workspaces & pending disclosure | `AdminDashboardOverviewDestinations.tsx` | None | Active |

## 3. Navigation Contract & User Flows

- **Canonical Route:** `/admin/admin_dashboard/dashboard_overview` (Next.js rewrite maps `/admin/...` → `/frontend_admin/...`).
- **Parent Domain Redirect:** `admin_dashboard/page.tsx` redirects to `ADMIN_DASHBOARD_OVERVIEW_ROUTES.ROOT`.
- **URL Search Params:** `?range=today|this_week|this_month|custom&from=YYYY-MM-DD&to=YYYY-MM-DD`.
- **Flow 1 (Horizon Switch):** User clicks a time horizon pill → URL updates via `router.replace(..., { scroll: false })` → both overview and leaderboard queries refetch with `range`, `startDate`, `endDate`.
- **Flow 2 (Manual Sync):** User clicks Sync Central → `query.refetch()` runs → toast deduplicated via `ADMIN_DASHBOARD_TOAST_IDS.SYNC_OVERVIEW` shows success or sanitized error.
- **Flow 3 (Leaderboard Sort):** User clicks sortable column header → client-side sort updates rank order and `aria-sort` + localized `aria-label`.

## 4. API Contract & UI Data Requirements

| Function | Method | Endpoint | Params | Response (`ApiSuccess<T>`) |
|---|---|---|---|---|
| `fetchAdminDashboardOverview` | GET | `/api/v1/admin/dashboard/overview` | `branchId?`, `range?`, `startDate?`, `endDate?` | `AdminDashboardOverviewPayload` |
| `fetchAdminDashboardBranchSummary` | GET | `/api/v1/admin/dashboard/overview/branch-summary` | `branchId?`, `range?`, `startDate?`, `endDate?` | `AdminDashboardBranchSummaryPayload` |

### UI Data Requirements Mapping
| UI Element | Required Field(s) | API Endpoint | Response Path | Availability | Nullable? | Mocked? | Fallback Behavior |
|---|---|---|---|---|---|---|---|
| KPI: Operating Branches | `operatingBranches` | `GET /api/v1/admin/dashboard/overview` | `data.operatingBranches` | `optional` | No | Yes | — |
| KPI: Active Members | `activeMembers`, `totalMembers` | `GET /api/v1/admin/dashboard/overview` | `data.activeMembers`, `data.totalMembers` | `required` | No | Yes | — |
| KPI: Seat Occupancy | `occupiedSeats`, `totalSeats` | `GET /api/v1/admin/dashboard/overview` | `data.occupiedSeats`, `data.totalSeats` | `required` | No | Yes | — |
| KPI: Collections | `monthlyRevenueMinor`, `currency` | `GET /api/v1/admin/dashboard/overview` | `data.monthlyRevenueMinor`, `data.currency` | `required` | No | Yes | — |
| Pulse: Complaints | `openComplaints` | `GET /api/v1/admin/dashboard/overview` | `data.openComplaints` | `required` | No | Yes | `0` |
| Pulse: Pending Dues | `pendingDuesMinor`, `currency` | `GET /api/v1/admin/dashboard/overview` | `data.pendingDuesMinor` | `required` | No | Yes | Formatted `0` |
| Pulse: Expiring | `expiringMembers` | `GET /api/v1/admin/dashboard/overview` | `data.expiringMembers` | `required` | No | Yes | `0` |
| Pulse: Lockers | `occupiedLockers`, `totalLockers` | `GET /api/v1/admin/dashboard/overview` | `data.occupiedLockers`, `data.totalLockers` | `required` | No | Yes | `0/0` |
| Leaderboard Rows | `branchId`, `branchName`, `city`, `managerName`, `occupiedSeats`, `totalSeats`, `revenueMinor`, `expensesMinor`, active member share (wire field `renewalRate`), `openComplaints` | `GET /api/v1/admin/dashboard/overview/branch-summary` | `data.branchSummary[]` | `required` (`city`, `managerName` nullable) | Yes | Yes | `displayValue()` (`—`) |

## 5. Query Key Registry & Server State

- Registry: `api/admin_dashboard_overview.query_keys.ts` (`adminDashboardOverviewQueryKeys`).
- Scope shape: `{ libraryId, branchId, userId, role }`.
- Root namespace: `'admin_dashboard_overview'`.
- `placeholderData` is gated by `buildDashboardScopeKey(scope)` so changing tenant, branch, user, or role NEVER flashes stale data from the previous scope.

## 6. Mutation Inventory & Lifecycle Operations

None. Both endpoints are read-only `GET` queries. No `POST`/`PUT`/`PATCH`/`DELETE` mutations exist in this submodule.

## 7. Permissions and Role Rules

- **Server-side authorization:** Enforced at `AdminDashboardOverviewQueryController` via `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, with tenant isolation via `@AdminTenantId()` and `resolveAuthorizedBranchId()`.
- **Client side:** Route resides under `frontend_admin`; zero privilege decisions are invented in JSX.

## 8. State Ownership & Architecture Flow

`page.tsx` (RSC) → `AdminDashboardOverviewMain.tsx` (layout/orchestration) → `useAdminDashboardOverviewData.ts` / `useAdminDashboardBranchLeaderboard.ts` (TanStack Query v5 + URL sync) → `admin_dashboard_overview.api.ts` (Zod validation + `apiFetch`) → Backend controller / MSW.

## 9. Offline, Loading, Empty, and Error States

- **Route loading:** `loading.tsx` structural skeleton matching header, horizon bar, 4 KPIs, 4 pulse cards, and 5 leaderboard rows.
- **Section loading:** KPI cards, pulse cards, and leaderboard each show CLS-stable skeletons.
- **Empty leaderboard:** Dedicated icon + `LEADERBOARD_EMPTY_TITLE` + `LEADERBOARD_EMPTY_DESC`.
- **Error / Retry:** Inline `role="alert"` banners with localized messages (`resolveAdminDashboardErrorMessage`) and Retry buttons; raw JS/5xx messages are never displayed.
- **Section isolation:** `AdminDashboardOverviewSectionErrorBoundary` wraps KPIs, Pulse, and Leaderboard independently.

## 10. Security and PII Rules

- Displays aggregate KPI counts, branch metadata (`branchName`, `city`, `managerName`), and branch-level financial totals only.
- No member phone numbers, passwords, OTPs, tokens, or raw API secrets exist in this submodule.
- Error monitoring (`reportAdminError`) logs module name and digest only.

## 11. Accessibility Requirements (A11y)

- Semantic HTML landmarks (`section`, `article`, `table`, `thead`, `tbody`, `th scope="col"`, `progress`).
- All interactive controls meet `min-h-11` (44px) and explicit `focus-visible:ring-2 focus-visible:ring-focus-ring`.
- Sortable headers expose `aria-sort` and localized `aria-label`.
- Occupancy progress uses native `<progress value max aria-label>` element.
- Animations are guarded with `motion-safe:` and reduced-motion fallbacks.

## 12. Background Tasks & Realtime Events

None. Manual sync via Sync Central button triggers `query.refetch()`.

## 13. Feature Flags & Tenant Settings

None referenced. Multi-currency formatting reads `currency` directly from the backend payload.

## 14. Cache Invalidation & Consistency

No mutations to invalidate. Switching branch in `AdminBranchProvider` triggers `queryClient.clear()`, and `placeholderData` is scope-gated by `buildDashboardScopeKey()`.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

- `ADMIN_DASHBOARD_OVERVIEW_CANONICAL_ROUTE` was removed from `url_config.ts` to obey Rule 11 (`_ROUTES` and `_API` exports only); `admin_dashboard/page.tsx` now redirects via `ADMIN_DASHBOARD_OVERVIEW_ROUTES.ROOT`.
- Never reintroduce `admin-dynamic-width-*`, `text-micro`, or `text-purple` — none of these classes exist in Tailwind v3 `tailwind.config.js`.
- Never hardcode `/ 100` for currency minor units — always use `convertMinorToMajor()` / `formatAdminDashboardCurrencyMinor()`.
- Locale namespace remains `ADMIN_DASHBOARD` to match the repository's merged runtime locale bundles (`repo-contracts-parity.test.ts`).

## 16. Test Coverage Map & Quality Gates

- `tests/AdminDashboardOverview.test.tsx` — route contract, URL config strict exports, API param forwarding, pulse badge deduplication, EN↔HI rendering, empty state, 500 error masking + retry recovery, custom date validation, query key scope isolation, error sanitizer, and section ErrorBoundary isolation.
- `tests/formatAdminDashboardCurrency.test.ts` — ISO 4217 divisors (`INR`, `USD`, `JPY`, `KRW`, `KWD`), null/invalid handling, EN/HI formatting.
- `tests/harness/AdminDashboardOverviewHarness.test.tsx` — isolated harness verification.
- Host Playwright E2E spec: `frontend_admin_e2e/admin_dashboard/dashboard_overview/dashboard_overview.spec.ts`.

## 17. Architecture Exceptions (ADRs)

| Decision | Chosen Approach | Rationale | Approver / Status |
|---|---|---|---|
| Folder Name | `dashboard_overview/` (no repeated `admin_dashboard_` prefix) | Exact canonical repo route taxonomy | Existing Repo Convention |
| Locale Namespace | `ADMIN_DASHBOARD` | Shared merged bundle key validated by `repo-contracts-parity.test.ts` | Existing Repo Convention |
| Tailwind Version | Tailwind v3 (`tailwind.config.js`) | Repository `package.json` locks `tailwindcss@^3.4.14` | Package.json Precedence |
| File Count | 21 executable business source files | Near Goldilocks 5–20 target range (total 39 files incl. route stubs, docs, config, contracts, locales, mocks, tests) | Compliant (no split needed — 1 cohesive read-only view) |

## 18. Known Contract Gaps & Bug Log

- Runtime live-backend browser verification is `DEFERRED_TO_HOST_RUNTIME` because local servers (`localhost:3000` / `localhost:4000`) are not running in this session.
- Backend `overview-locales/{en,hi}/admin-dashboard-overview-{errors,messages}.json` are populated (EN + Hindi Devanagari). Frontend never displays raw message keys.
- `ADMIN_DASHBOARD_HTTP_STATUS` now derives from `StatusCodes` (`http-status-codes`) and MSW scenarios use `ADMIN_DASHBOARD_HTTP_STATUS.OK`.
- Live PostgreSQL `library_os_master` read-only check verified all read tables, populated + empty tenant isolation (`0` rows), and `00.04` fresh disposable DB migrations passed `255/255` (`158` tables, recorded in Unit 10).

## 19. Rule Compliance Checklist

- [x] Rule 1: Canonical subfolders (`api/`, `components/`, `config/`, `constants/`, `contracts/`, `hooks/`, `locales/`, `mocks/`, `schemas/`, `tests/`, `types/`, `utils/`), all files under hard line limits.
- [x] Rule 3: Role+submodule prefixing (`admin_dashboard_overview.constants.ts` normalized).
- [x] Rule 4 / 36: Zero hardcoded hex/RGB/Tailwind raw colors, zero nonexistent `text-micro`/`text-purple`/`admin-dynamic-width-*`.
- [x] Rule 5 / 6 / 8 / 15C: TanStack Query v5, scope-gated `placeholderData`, `role`/`userId`/`libraryId`/`branchId` keys, zero `Hooks -> Component` imports.
- [x] Rule 9 / 26: Structural skeleton `loading.tsx`, branded `error.tsx`/`not-found.tsx`, section Error Boundaries.
- [x] Rule 11: Strictly `_ROUTES` and `_API` exports in `url_config.ts`.
- [x] Rule 14 / 82: Safe localized error masking, deduplicated `sonner` toast IDs.
- [x] Rule 15F / 80: Currency-aware minor-unit conversion (`convertMinorToMajor`), `@tanstack/react-virtual` for >50 rows, `displayValue()` fallback.
- [x] Rule 75 / 75D: Module-owned `mocks/` (`fixtures/`, `handlers/`, `scenarios/`) with 3 scale tiers and `ApiResponse<T>` envelope symmetry.
- [x] Extended Rule 18: 100% EN/HI parity synced with `admin_merged_{en,hi}.json`.
- [ ] Live backend browser verification — `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness

- **Primary Route:** `/admin/admin_dashboard/dashboard_overview` (physical: `src/app/frontend_admin/admin_dashboard/dashboard_overview/page.tsx`)
- **Unit & Integration Tests:** `npx vitest run src/app/frontend_admin/admin_dashboard/dashboard_overview`
- **Harness:** `tests/harness/AdminDashboardOverviewHarness.tsx` (supports `locale="en" | "hi"`)
- **MSW Scenarios (`mocks/scenarios/admin_dashboard_overview.scenarios.ts`):** `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`
- **Fixtures (`mocks/fixtures/admin_dashboard_overview.fixtures.ts`):** Tier 1 (10), Tier 2 (100), Tier 3 (500) branches.

## 21. Module Portability & Host Integration Guide

1. Copy `src/app/frontend_admin/admin_dashboard/dashboard_overview/` into the target host.
2. Mount `admin_dashboard/page.tsx` redirecting to `ADMIN_DASHBOARD_OVERVIEW_ROUTES.ROOT`.
3. Provide the 7 host contracts declared in `contracts/host-stubs.d.ts`.
4. Merge `locales/admin_dashboard_overview_{en,hi}.json` into the host `next-intl` bundle and verify live backend routes `/api/v1/admin/dashboard/overview` and `/api/v1/admin/dashboard/overview/branch-summary`.

## 22. Deliverables & Version History (8/8 Portability Score)

- [x] 1. ZIP Self-Sufficiency (`contracts/host-stubs.d.ts` aligned 1:1 with host)
- [x] 2. Zero Cross-Module Business Imports
- [x] 3. Mock Parity & Scenario Completeness (6 scenarios + 3 scale tiers)
- [x] 4. Standalone Harness (`AdminDashboardOverviewHarness.tsx`)
- [x] 5. Token Integrity (Tailwind v3 semantic tokens verified)
- [x] 6. Triad UI States (Skeleton, Empty, Error + Retry, Section Error Boundaries)
- [x] 7. Mutation Safety (Read-only module; zero mutations)
- [x] 8. Responsive Breakpoints (Mobile card-stack + desktop table + RTL logical utilities)

| Version | Date | Author | Changes |
|---|---|---|---|
| v2.0.0 | 2026-12-19 | AI Audit & Repair | Extracted `types/`, `schemas/`, `mocks/`; fixed `admin-dynamic-width-*`, `text-purple`, `text-micro`, duplicate pulse badge, hardcoded EN strings, `/100` divisor, scope-gated `placeholderData`, `url_config.ts` extra export, structural `loading.tsx`, section Error Boundaries, error sanitization, `host-stubs.d.ts`, harness, tests, and docs. |
