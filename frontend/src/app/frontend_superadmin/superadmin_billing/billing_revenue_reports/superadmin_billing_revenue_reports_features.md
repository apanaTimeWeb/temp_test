---
feature: "superadmin_billing_revenue_reports"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-api-contract"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-local-audit"
documentation_status: "current"
portability_score: "NOT_VERIFIED_HOST_RUNTIME"
---

# superadmin_billing_revenue_reports — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
- **Scope:** Superadmin Outstanding Receivables, Revenue KPIs, Aging Analysis, and Automated Dunning Queue at `/superadmin/superadmin_billing/billing_revenue_reports`. Supports backend-filtered `agingBucket` and `status` views, masked phone display, WhatsApp dunning reminders (`noopener,noreferrer`), double-verified financial late-fee penalty application (`POST /late-fee`), formula-safe CSV aging export, and pagination.
- **Non-scope:** Invoice creation/credit notes (`billing_invoices`), transactions ledger (`billing_transactions`), and host runtime browser/E2E tests.
- **Backend Pair (1:1 Rule 11):** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/`
- **Approved External Infrastructure (≤ 7):** `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `sonner`, `next-intl`, `@tanstack/react-query`, `lucide-react`.

## 2. Screen Inventory & Component Responsibility Map
| Surface | Components | API | Status |
|---|---|---|---|
| Revenue & Dunning Queue | `SuperadminBillingOutstandingRevenueReports.tsx`, `Pagination`, `EmptyState`, `SectionBoundary` | `GET /outstanding-revenue-reports`, `POST /late-fee` | Live |
| Loading / Error / Not-Found | `loading.tsx`, `Skeleton`, `error.tsx`, `not-found.tsx` | N/A | Live |

## 3. Navigation Contract
- Routes defined strictly via `SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES`.

## 4. API Contract (Verified 1:1 Backend Ownership)
| Method | Endpoint | Controller | Notes |
|---|---|---|---|
| `GET` | `/api/v1/superadmin/billing/outstanding-revenue-reports` | `QueryController.getProjection` | Params: `agingBucket` (`0-7d\|8-30d\|31-60d\|60+d`), `status` (`Overdue\|Failed\|Partially Paid`), `format` (`json\|rag`) |
| `POST` | `/api/v1/superadmin/billing/outstanding-revenue-reports/late-fee` | `CommandController.applyLateFee` | `invoiceId`, `feeAmountInr` (1..100000, default 500), mandatory `Idempotency-Key: UUIDv4` |

## 5. Query Key Registry
- `SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS`: `all`, `list()`, `scopedAll(scope)`, `scopedList(scope, filters)`.

## 6. Mutation Inventory & Idempotency
- `applyBillingLateFee` (`POST /late-fee`): protected by `useSuperadminBillingRevenueReportsConfirm()` double-verification dialog (Rule 71); `lateFeeKeyRef` keyed per `invoiceId`, reused on retry, cleared on `onSuccess`; zero optimistic updates.

## 7. Permissions & Role Rules
- Backend guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`).

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, session-scoped query keys).
- Transient UI state: Local React state (aging/status filters, pagination).

## 9. Offline & Reconnect Behavior
- Inline `role="alert"` error banner with `Retry Query` button + deduplicated error toast.

## 10. Security & PII Rules
- Phones masked in table list via `maskSensitivePhone()`. Formula-safe CSV neutralization. `popup.opener = null` on WhatsApp links.

## 11. Accessibility Requirements
- Accessible native `<dialog>` confirmation with `aria-labelledby`, `Escape` cancel, and focus restoration. `role="status"` skeleton, `role="alert"` errors, `focus:ring-2 focus:ring-focus-ring`.
- Browser axe-core / 7-viewport / 200% zoom checks: `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None on client.

## 13. Feature Flags
- None in supplied scope.

## 14. Cache Invalidation
- Successful `applyBillingLateFee` invalidates `scopedAll(scope)`.

## 15. Async States & Error Boundaries
- `loading.tsx`, `error.tsx`, `not-found.tsx`, `SuperadminBillingRevenueReportsSectionBoundary`, `SuperadminBillingRevenueReportsEmptyState`.

## 16. Formatting & Localization
- `FormatCurrency()`, `displayValue()`, `maskSensitivePhone()`.
- Full EN/HI `SUPERADMIN_BILLING_REVENUE_REPORTS` bundle synced into `src/lib/locales/superadmin_merged_{en,hi}.json`.

## 17. Data Table & Interactive Controls
- Backend-wired `agingBucket` & `status` filter selects, reset button, CSV aging export, WhatsApp reminder, double-verified late fee, pagination.

## 18. Form Validation & DTO Parity
- Response envelopes validated via Zod (`billingOutstandingProjectionResponseSchema`, `billingLateFeeResponseSchema`).

## 19. Migration & Rollback
- Atomic leaf-local changes under `superadmin_billing/billing_revenue_reports/`.

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `mocks/SuperadminBillingRevenueReportsFixtures.ts`.
- Tests: `tests/SuperadminBillingRevenueReports.test.tsx`, `tests/SuperadminBillingRevenueReportsAuditRegressions.test.ts`.

## 21. Known Contract Gaps & Deferred Items
- Live 401/403 E2E, Playwright, axe-core, 7-viewport screenshots, 200% zoom, and host cookie/CSRF checks: `DEFERRED_TO_HOST_RUNTIME`.

## 22. Deliverables & Version History
- **V2 (2026-12-19 Enterprise Audit & Repair):**
  - Removed all 3 cross-imports (`SuperadminTablePagination`, `extractSuperadminArray`, `SuperadminLoader`).
  - Split mapping helpers into `Mappers.ts`; dropped `useSuperadminBillingRevenueReportsData.ts` from 157 → 115 lines.
  - Added Rule 71 confirmation dialog (`useSuperadminBillingRevenueReportsConfirm`) before financial late fee mutations.
  - Wired backend `agingBucket` and `status` DTO filters + session-scoped query keys.
  - Added `FormatCurrency`, `displayValue`, `maskSensitivePhone`, formula-safe CSV export, `SectionBoundary`, `EmptyState`, matching `Skeleton`, full EN/HI locales, and `AuditRegressions.test.ts`.
- **V3 (2026-12-24 Unit 04 Combined FE+BE Audit & Repair):**
  - Replaced generic `throw new Error` with `BillingRevenueReportsRequestError` in `api.ts` and `useSuperadminBillingRevenueReportsData.ts`.
  - Added status-aware `401`/`403`/`404`/`timeout` load error banners (`LOAD_ERROR_*` synced to merged EN/HI locales).
  - Masked phone numbers in WhatsApp dunning confirmation toast (`maskSensitivePhone(phone)`) and removed `'Library Tenant'` fake fallback in `Mappers.ts`.
  - Added `id`/`name` attrs + `min-h-11` (`44px`) touch targets across header buttons, filter selects/reset, table actions, and pagination; clamped `safePage` when filtered result shrinks.
