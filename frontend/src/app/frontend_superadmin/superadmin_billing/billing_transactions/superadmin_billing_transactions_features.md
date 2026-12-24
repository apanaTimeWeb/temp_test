---
feature: "superadmin_billing_transactions"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-api-contract"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-local-audit"
documentation_status: "current"
portability_score: "NOT_VERIFIED_HOST_RUNTIME"
---

# superadmin_billing_transactions — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
- **Scope:** Read-only Superadmin audit ledger for platform payment transactions at `/superadmin/superadmin_billing/billing_transactions`. Supports live search (300ms debounced), payment method, gateway, and status filtering aligned to the backend DTO, manual ledger refresh, failed transaction re-sync, audit toast inspection, formula-safe CSV export, and pagination.
- **Non-scope:** Invoice creation / credit notes (`billing_invoices`), revenue analytics (`billing_revenue_reports`), and host auth/browser E2E enforcement.
- **Backend Pair (1:1 Rule 11):** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/`
- **Approved External Infrastructure (≤ 7):** `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `sonner`, `next-intl`, `@tanstack/react-query`, `lucide-react`.

## 2. Screen Inventory & Component Responsibility Map
| Surface | Components | API | Status |
|---|---|---|---|
| Transactions Ledger | `SuperadminBillingTransactionsLedger.tsx`, `SuperadminBillingTransactionsPagination.tsx`, `SuperadminBillingTransactionsEmptyState.tsx`, `SuperadminBillingTransactionsSectionBoundary.tsx` | `GET /api/v1/superadmin/billing/transactions-ledger` | Live |
| Loading Boundary | `loading.tsx`, `SuperadminBillingTransactionsSkeleton.tsx` | N/A | Live |
| Error / Not-Found | `error.tsx`, `not-found.tsx` | N/A | Live |

## 3. Navigation Contract
- Routes defined strictly via `SUPERADMIN_BILLING_TRANSACTIONS_ROUTES` (`root`, `invoices`, `revenueReports`, `dashboardOverview`).

## 4. API Contract (Verified 1:1 Backend Ownership)
| Method | Endpoint | Controller | Query Params |
|---|---|---|---|
| `GET` | `/api/v1/superadmin/billing/transactions-ledger` | `SuperadminBillingTransactionsLedgerQueryController.getProjection` | `status` (`Success\|Failed\|Refunded\|Pending`), `gateway` (`Razorpay\|Stripe\|Cashfree\|Dynamic UPI QR`), `method` (`UPI\|Card\|Netbanking\|Direct Transfer`), `format` (`json\|rag`) |

## 5. Query Key Registry
- `SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS`: `all`, `list()`, `scopedAll(scope)`, `scopedList(scope, filters)`.

## 6. Mutation Inventory
- Read-only ledger; zero state-changing POST/PUT/PATCH/DELETE endpoints exposed.

## 7. Permissions & Role Rules
- Backend guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`).

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, session-scoped query key).
- Transient UI state: Local React state (filters, debounced search, pagination).

## 9. Offline & Reconnect Behavior
- Displays inline `role="alert"` error banner with `Retry Query` button and deduplicated error toast.

## 10. Security & PII Rules
- Formula-safe CSV neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`). Zero `console.log`, zero secrets, zero raw `fetch`/`axios`.

## 11. Accessibility Requirements
- Semantic `<table>`, `aria-label` on search/filters/audit actions, `role="status"` on loading skeleton, `role="alert"` on errors, visible `focus:ring-2 focus:ring-focus-ring`.
- Browser axe-core / 7-viewport / 200% zoom checks: `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None on client.

## 13. Feature Flags
- None in supplied scope.

## 14. Cache Invalidation
- Manual refresh triggers `query.refetch()`.

## 15. Async States & Error Boundaries
- `loading.tsx` matching table skeleton, `error.tsx`, `not-found.tsx`, `SuperadminBillingTransactionsSectionBoundary`, `SuperadminBillingTransactionsEmptyState`.

## 16. Formatting & Localization
- Currency formatted via module-local `FormatCurrency()` with active `useLocale()`.
- Nullable values rendered via `displayValue()`.
- Full EN/HI `SUPERADMIN_BILLING_TRANSACTIONS` locale bundle (`locales/superadmin_billing_transactions_{en,hi}.json`) synced into `src/lib/locales/superadmin_merged_{en,hi}.json`.

## 17. Data Table & Interactive Controls
- Responsive `overflow-x-auto` table with method, gateway, status filters, 300ms debounced search, reset button, CSV export, and leaf-local pagination.

## 18. Form Validation & DTO Parity
- Zod schema validation on response envelope (`billingTransactionsLedgerResponseSchema`). Query params match `SuperadminBillingTransactionsLedgerFilterDto` 1:1.

## 19. Migration & Rollback
- Atomic leaf-local changes under `superadmin_billing/billing_transactions/`.

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `mocks/SuperadminBillingTransactionsFixtures.ts`.
- Tests: `tests/SuperadminBillingTransactions.test.tsx`, `tests/SuperadminBillingTransactionsAuditRegressions.test.ts`.

## 21. Known Contract Gaps & Deferred Items
- Live 401/403 E2E, Playwright, axe-core, 7-viewport screenshots, 200% zoom, and host cookie/CSRF checks: `DEFERRED_TO_HOST_RUNTIME`.
- No interactive forms or destructive mutations exist in this read-only ledger (Rules 20/21 non-applicable).

## 22. Deliverables & Version History
- **V3 (2026-12-24 Unit 05 Combined FE+BE Audit & Repair):**
  - Added `utils/SuperadminBillingTransactionsError.ts` (`BillingTransactionsRequestError`, closed statusCode/errorCode tag helper).
  - Updated `api/`, `hooks/`, and `Ledger.tsx` to surface status-aware `401`/`403`/`404`/`timeout` alerts without leaking raw server error text; fixed unhandled promise rejection on `Retry Query` button.
  - Added `id`/`name` attributes and `min-h-11` (`44px`) touch targets across header, nav links, search, filter selects, reset, table actions, and pagination controls.
  - Added `safePage` clamping, explicit `GATEWAY_MAP` (removed `as` cast), composite React `key={`${txn.id}-${txn.invoiceId}`}`, localized EN/HI status badges (`Record<string, string>`), distinct `Refunded` (`bg-purple-bg text-purple-text`) badge, optional `failureReason` display, and `displayValue(txn.utr)` inside `AUDIT_INFO` toast.
  - Updated `BADGE_LIVE` honestly to `PostgreSQL Projection` / `PostgreSQL लेजर प्रोजेक्शन` and disabled CSV export when zero rows match.
  - Synced all EN/HI keys into `frontend/src/lib/locales/superadmin_merged_{en,hi}.json`.
- **V2 (2026-12-19 Enterprise Audit & Repair):**
  - Removed all 3 role-bucket cross-imports (`SuperadminTablePagination`, `extractSuperadminArray`, `SuperadminLoader`).
  - Added leaf-local `Pagination`, `Skeleton`, `EmptyState`, `SectionBoundary`, `Envelope`, `Formatters`, `ExportUtils`.
  - Wired backend `status`, `gateway`, and `method` DTO query filters + 300ms debounced search + session-scoped query keys.
  - Replaced raw `₹` / `|| '—'` with `FormatCurrency()` and `displayValue()`, fixed contrast tokens across `error.tsx`, `not-found.tsx`, `page.tsx`, and `Ledger.tsx`.
  - Added full EN/HI locale bundle synced to `superadmin_merged_{en,hi}.json` and `SuperadminBillingTransactionsAuditRegressions.test.ts`.
