---
feature: "manager_accounts_daily_settlement"
owner_role: "manager"
module_version: 2
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-audit-u1"
documentation_status: "current"
portability_score: "7/8 (live backend E2E deferred — port 4000 offline)"
---

# Manager Accounts Daily Settlement — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
This autonomous sub-module enables Branch Managers to reconcile shift-wise physical cash drawers against ledger collections, inspect UPI/QR collections and petty counter expenses, count currency denominations, generate printable/WhatsApp handover receipts, and export CSV settlement reports. It owns the route `/frontend_manager/manager_accounts_assets/accounts_daily_settlement`.

- **Owner Role:** `MANAGER` (`BRANCH_MANAGER`, `ADMIN` also permitted by backend `@Roles`)
- **Paired Backend Controller:** `api/v1/manager/accounts/daily-settlements` (`ManagerAccountingDailySettlementQueryController` & `ManagerAccountingDailySettlementCommandController`)
- **Non-Scope:** Backend database migrations, authorization guard implementation, payment gateway refunds, and unrelated asset/expense sibling workflows.

### 5-Gate Sub-Module Qualification & File Count Evidence
- Gate 1 (Navigation): Independent route & sidebar destination (`/frontend_manager/manager_accounts_assets/accounts_daily_settlement`)
- Gate 2 (State/Lifecycle): Independent TanStack Query v5 server state & URL search params (`horizon`, `date`, `status`, `shift`, `q`)
- Gate 3 (Source Count): 28 executable business files (cohesive single operational workflow: shift settlement list + KPIs + reconciliation details + denomination/handover counter + CSV/print). Per Rule 11, kept unified rather than artificially fragmented.
- Gate 4 (Testability): Isolated Vitest/RTL suite + `tests/harness/ManagerAccountsDailySettlementHarness.tsx` + 5 canonical MSW scenarios.
- Gate 5 (Backend Lifecycle): 1:1 paired backend module `manager-accounting/accounting-daily-settlement`.

### Approved External Dependencies (≤ 7 Contracts)
- `@/lib/api` (`apiFetch`, `ApiResponseError`, `createIdempotencyKey`)
- `@/lib/auth` (`getCurrentUser`)
- `@/lib/logger` (`logger`)
- `@/lib/useModalScrollLock` (`useModalScrollLock`)
- `@/lib/errorMonitoring` (`reportAdminError`)
- Framework packages: `next`, `react`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `next-intl`, `lucide-react`, `sonner`

## 2. Screen Inventory & Component Responsibility Map
| File | Responsibility |
|---|---|
| `components/ManagerAccountsDailySettlementMain.tsx` | Thin client entry forwarding `view`/`id` route props |
| `components/ManagerAccountsDailySettlementLoadingState.tsx` | Localized layout-matching skeleton UI |
| `components/ManagerAccountsDailySettlementSectionErrorBoundary.tsx` | Section-level React Error Boundary with Retry |
| `components/ManagerAccountsDailySettlementEmptyState.tsx` | Accessible empty & filtered-empty state |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementPage.tsx` | Primary orchestrator, URL sync, debounced search, async states |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementHeader.tsx` | Page title, scope badge, print/sync/export/denomination actions |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementTimeHorizonBar.tsx` | Date horizon pills & custom date picker |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementKpis.tsx` | 4 semantic KPI cards (Cash, UPI, Expenses, Net) with interactive status filter |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementToolbar.tsx` | Status tabs (incl. Discrepancy Flagged), search, shift filter, export |
| `components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementDetailsModal.tsx` | Reconciliation breakdown modal (`Opening + Cash - Expenses`), variance & notes |
| `components/manager_accounts_daily_settlement_table_parts/ManagerAccountsDailySettlementColumns.tsx` | Column definitions & row actions |
| `components/manager_accounts_daily_settlement_table_parts/ManagerAccountsDailySettlementNativeTable.tsx` | Desktop sortable/paginated table + mobile card-stack (<768px) |
| `components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementConfirmModal.tsx` | Double-verification settle dialog (`useRef` focus trap/restoration) |
| `components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationAndHandoverModal.tsx` | RHF v7 + Zod denomination counter & handover receipt modal |
| `components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationCounterTab.tsx` | Denomination grid, discrepancy alert, retained float & validated handover form |
| `components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementHandoverReceiptTab.tsx` | Printable receipt & WhatsApp copy summary (no hardcoded demo branch/phone) |

## 3. Navigation Contract & User Flows
- Canonical route: `MANAGER_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root` = `/frontend_manager/manager_accounts_assets/accounts_daily_settlement`.
- Key flows: (1) Filter by horizon/date/status/shift/search (URL-synced), (2) Sync live balances & KPIs, (3) Export CSV via backend endpoint, (4) Inspect shift audit details, (5) Confirm shift settlement, (6) Count cash denominations & submit handover receipt with dirty guard & idempotency key.

## 4. API Contract & UI Data Requirements
Verified against `backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/`:
| Function | Method | Endpoint | Query / Body | Response (`ApiSuccess<T>`) |
|---|---|---|---|---|
| `fetchManagerDailySettlements` | GET | `/api/v1/manager/accounts/daily-settlements` | `date?`, `branchId?`, `status?`, `page?`, `limit? (<=100)` | `Entry[]` (UUID `id` preserved) |
| `fetchManagerDailySettlementKpis` | GET | `/api/v1/manager/accounts/daily-settlements/kpis` | `date?`, `branchId?` | `{ totalCashCollectedMinor, totalUpiCollectedMinor, totalExpensesMinor, netExpectedCashMinor, pendingCount, settledCount }` |
| `exportManagerDailySettlementsReport` | GET | `/api/v1/manager/accounts/daily-settlements/export-csv` | `date?`, `branchId?`, `limit?` | `{ filename, csv, count }` |
| `settleManagerDailyShift` | POST | `/api/v1/manager/accounts/daily-settlements/:shift/settle` | `SettleManagerShiftDto` + `Idempotency-Key: UUIDv4` | `Entry` (`PENDING_APPROVAL` / `DISCREPANCY_FLAGGED`) |

## 5. Query Key Registry & Server State
`api/manager_accounts_daily_settlement.query_keys.ts` exports `scopedAll`, `scopedList`, and `scopedKpis` including `{ tenantId, branchId, userId }` derived from `getCurrentUser('manager')`. Legacy `list`/`kpis` helpers remain backward-compatible.

## 6. Mutation Inventory & Lifecycle Operations
- `settleManagerDailyShift`: `POST :shift/settle`, UUIDv4 `Idempotency-Key` stored in `useRef` per shift intent and reused on retry. Invalidates `scopedAll(scope)` on success. Non-optimistic (financial operation).
- `exportManagerDailySettlementsReport`: Server-driven CSV download with UTF-8 BOM and sanitized filename.

## 7. Permissions & Role Rules
Backend enforces `JwtAuthGuard` + `RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Frontend displays safe localized messages on `401`/`403`. Server-side enforcement verified in backend controller source; live runtime call deferred while port 4000 is offline.

## 8. State Ownership & Architecture Flow
- Server state: TanStack Query v5 (`useManagerAccountsDailySettlementData.ts`).
- Shareable filters: URL Search Params (`horizon`, `date`, `status`, `shift`, `q`).
- Form state: RHF v7 + Zod (`useManagerAccountsDailySettlementHandoverForm.ts`).
- Zero business entities persisted in `localStorage`.

## 9. Offline, Loading, Empty, and Error States
Layout-matching `ManagerAccountsDailySettlementLoadingState`, dedicated `ManagerAccountsDailySettlementEmptyState` (search vs date scope), inline error banner with Retry, route-segment `error.tsx`, branded `not-found.tsx`, and section-level Error Boundaries around KPIs and table.

## 10. Security & PII Rules
Zero hardcoded demo owner/manager names or phone numbers; zero client secrets; backend domain messages rendered as plain text; thrown JS/network errors mapped to localized strings; CSV formula-injection escaping active.

## 11. Accessibility Requirements (WCAG 2.2 AA)
Semantic `table`/`thead`/`tbody`/`th`/`td` on desktop, card-stack on `<768px`, `aria-sort` + `aria-label` on sort controls, `aria-pressed` on filter pills, `aria-invalid` + `aria-describedby` + auto-focus on form errors, focus trap + restoration + scroll lock on all 3 modals, `≥44×44px` (`min-h-11`) touch targets, `motion-safe:` guarded animations.

## 12. Background Tasks & Realtime Events
None required or registered by this module.

## 13. Feature Flags & Tenant Settings
None consumed. Currency uses integer minor units via `formatManagerDailySettlementCurrency` + active `useLocale()`.

## 14. Cache Invalidation & Consistency
`settleManagerDailyShift` invalidates `scopedAll(scope)` on success and reconciles open details modal with server response.

## 15. Migration, Rollback & Edge Cases
- Expected closing drawer cash formula matches backend strictly: `openingCashMinor + cashCollectedMinor - expensesPaidMinor` (UPI goes directly to bank).
- Backend status values `PENDING_APPROVAL` and `DISCREPANCY_FLAGGED` are preserved in `rawStatus` and bucketed to `pending` / `variance` (never silently hidden as `settled`).
- `this_week` and `this_month` query broadly (since backend DTO accepts single `date` only) and filter deterministically by `settlementDate`.

## 16. Test Coverage Map
- `tests/ManagerAccountsDailySettlementApiContract.test.ts`
- `tests/ManagerAccountsDailySettlementQueryKeys.test.ts`
- `tests/ManagerAccountsDailySettlementConfirmModal.test.tsx`
- `tests/ManagerAccountsDailySettlementDetailsModal.test.tsx`
- `tests/ManagerAccountsDailySettlementDenominationAndHandoverModal.test.tsx`
- `tests/ManagerAccountsDailySettlementPage.test.tsx`
- `tests/ManagerAccountsDailySettlementDisplayValue.test.ts`
- `tests/ManagerAccountsDailySettlementFormatting.test.ts`
- `tests/ManagerAccountsDailySettlementDemoRepository.test.ts`
- `tests/ManagerAccountsRouteQueryPropagation.test.ts`

## 17. Architecture Exceptions
- Host repository uses Tailwind CSS `v3.4.14` + Next.js `14.2.18` (authoritative per `package.json`).
- Host `package.json` omits `http-status-codes`; module defines named `SETTLEMENT_HTTP_STATUS` constants without adding unapproved packages.
- 28 executable business files retained together as one cohesive operational settlement workflow (Rule 11).

## 18. Known Contract Gaps
- Backend `ManagerDailySettlementQueryDto` accepts single `date` (not `fromDate`/`toDate`); range horizons filter client-side over fetched rows (limit 100).
- Backend `settleShift` persists `'PENDING_APPROVAL'` / `'DISCREPANCY_FLAGGED'`, which are not yet listed in `ManagerDailySettlementQueryDto` `SETTLEMENT_STATUS_VALUES` enum (backend read-only; frontend handles them gracefully).
- Live backend server on port `4000` is not running during this audit (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Summary
Verified via Vitest, TypeScript check, static scan, and EN/HI locale parity (`ui=332`, `errors=16`). Zero cross-module imports (removed `ManagerLoader` role-level import).

## 20. Standalone Run, Mock & Test Harness
- Route: `/frontend_manager/manager_accounts_assets/accounts_daily_settlement`
- Test command: `npx vitest run src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests`
- Harness: `tests/harness/ManagerAccountsDailySettlementHarness.tsx` + `tests/harness/bootstrap.ts`
- Scenarios: `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401` in `mocks/scenarios/manager_accounts_daily_settlement.scenarios.ts`.

## 21. Module Portability & Host Integration Guide
1. Copy `accounts_daily_settlement/`.
2. Register `MANAGER_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root` in host navigation.
3. Match `contracts/host-stubs.d.ts` against host `src/lib/*`.
4. Merge `locales/manager_accounts_daily_settlement_domain_{en,hi}.json` into host `next-intl` bundle.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| `v2.1.1` | 2026-12-21 | Extracted `utils/ManagerAccountsDailySettlementWhatsApp.ts` (≤120 line utility cap), localized `buildWhatsAppHandoverSummary` with 19 `wa_*` EN/HI keys (`373=373` parity) + Hindi regression test, ran `FE ESLint` (`0` errors), and verified all 7 real PostgreSQL TX/audit/outbox/isolation/409 assertions on `library_os_test` (`ROLLED_BACK_CLEANLY`). |
| `v2.1.0` | 2026-12-21 | Combined FE+BE Unit 1 pass: eliminated standalone `ManagerAccountsDailySettlementStyles.css` in favor of Tailwind semantic tokens, mapped backend `errorCode`s & blocked raw `errors.*`/`ACCOUNTING.*`/`IDEMPOTENCY.*` keys from leaking to users, surfaced KPI errors with Retry, fixed falsy `0` KPI count fallback, fingerprinted `Idempotency-Key` per `(shift + payload)`, aligned `SETTLEMENT_STATUS_VALUES` with canonical PG enums (`PENDING_APPROVAL`, `DISCREPANCY_FLAGGED`), and added EN/HI error keys + regression tests. |
| v2.0.0 | 2026-12-19 | Full Unit 1 audit & repair: backend contract alignment, UUID ID preservation, variance status support, RHF+Zod handover form, async pending/failure locking, formula fix, removed hardcoded demo PII & ManagerLoader import, full EN/HI i18n, mobile card-stack, focus traps, section error boundaries, URL sync, debounced search, semantic tokens, 10 test suites. |
