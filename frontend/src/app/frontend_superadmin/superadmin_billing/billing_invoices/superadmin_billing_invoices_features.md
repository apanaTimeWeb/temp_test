---
feature: "superadmin_billing_invoices"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-api-contract"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-local-audit"
documentation_status: "current"
portability_score: "NOT_VERIFIED_HOST_RUNTIME"
---

# superadmin_billing_invoices — Feature Map (22 Canonical Sections)

## 1. Scope and Non-Scope
- **Scope:** Independently refreshable Superadmin SaaS Tax Invoices & Billing workflow at `/superadmin/superadmin_billing/billing_invoices`. Allows Superadmins to view live platform invoices, filter by status/method/search (300ms debounced), toggle Rule 70 interactive KPI filters (`Paid`, `Overdue`, `Pending`), inspect invoice tax breakdowns (`CGST`/`SGST`/`IGST`), create sequential GST tax invoices (`INV-2026-XXXX`), issue linked credit notes (`CN-2026-*`), export formula-safe CSV / HTML-escaped Excel / print statements, and configure automated payment failure retry & grace-buffer policies.
- **Non-scope:** Sibling billing workflows (`billing_transactions`, `billing_revenue_reports`), backend auth/tenant enforcement, and host runtime browser/E2E verification.
- **Backend Pair (1:1 Rule 11):** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/`
- **Approved External Infrastructure (≤ 7):** `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `@/lib/useModalScrollLock`, `@/components/ui/combobox/SearchableCombobox`, `sonner`, `next-intl`.

## 2. Screen Inventory & Component Responsibility Map
| Screen / Section | Route / Surface | Key Components | API Endpoints | Status |
|---|---|---|---|---|
| Invoices Workspace | `/superadmin/superadmin_billing/billing_invoices` | `SuperadminBillingInvoicesPageClient.tsx`, `SuperadminBillingInvoicesKpiCards.tsx`, `SuperadminBillingInvoicesFilterBar.tsx`, `SuperadminBillingInvoicesSemanticTable.tsx` | `GET /api/v1/superadmin/billing/invoices` | Live |
| Create Invoice Modal | Modal over workspace | `SuperadminBillingCreateInvoiceModal.tsx`, `useSuperadminBillingCreateInvoiceForm.ts`, `AddressSection`, `TaxSection`, `PaymentControls` | `GET /libraries`, `POST /api/v1/superadmin/billing/invoices` | Live |
| Invoice Detail Modal | Modal over workspace | `SuperadminBillingInvoiceDetailModal.tsx` | Local row data + print/PDF/WhatsApp/email client | Live |
| Credit Note Modal | Modal over workspace | `SuperadminBillingCreditNoteModal.tsx` | `POST /api/v1/superadmin/billing/invoices/credit-notes` | Live |
| Payment Failure Rules Modal | Modal over workspace | `SuperadminPaymentFailureRulesModal.tsx`, `useSuperadminPaymentFailurePolicy.ts` | `GET /failure-policy`, `PUT /failure-policy` | Live |

## 3. Navigation Contract
- Canonical route exported strictly via `SUPERADMIN_BILLING_INVOICES_ROUTES` in `config/superadmin_billing_invoices.url_config.ts`.
- Sibling tab links navigate to `TRANSACTIONS` and `REVENUE_REPORTS` without cross-module business imports.

## 4. API Contract (Verified 1:1 Backend Ownership)
| Method | Endpoint | Backend Controller | Notes |
|---|---|---|---|
| `GET` | `/api/v1/superadmin/billing/invoices` | `SuperadminBillingInvoicesQueryController.list` | Supports `search`, `status`, `billingCycle`, `gateway`, `page`, `limit` (max 100) |
| `GET` | `/api/v1/superadmin/billing/invoices/libraries` | `SuperadminBillingInvoicesQueryController.listLibraries` | Registered tenant library options for invoice creation |
| `GET` | `/api/v1/superadmin/billing/invoices/failure-policy` | `SuperadminBillingInvoicesQueryController.getFailurePolicy` | Grace buffer & retry policy |
| `GET` | `/api/v1/superadmin/billing/invoices/:invoiceId` | `SuperadminBillingInvoicesQueryController.detail` | Invoice detail |
| `POST` | `/api/v1/superadmin/billing/invoices` | `SuperadminBillingInvoicesCommandController.create` | Strict Zod DTO; `Idempotency-Key: UUIDv4` |
| `PATCH` | `/api/v1/superadmin/billing/invoices/:invoiceId` | `SuperadminBillingInvoicesCommandController.update` | Optional `expectedRevision`; `Idempotency-Key: UUIDv4` |
| `POST` | `/api/v1/superadmin/billing/invoices/credit-notes` | `SuperadminBillingInvoicesCommandController.issueCreditNote` | `reason` max 500 chars; `Idempotency-Key: UUIDv4` |
| `PUT` | `/api/v1/superadmin/billing/invoices/failure-policy` | `SuperadminBillingInvoicesCommandController.updateFailurePolicy` | `maxRetries` (1..10), `graceDaysBeforeSuspension` (0..60); `Idempotency-Key: UUIDv4` |

## 5. Query Key Registry
- Scoped via `SUPERADMIN_BILLING_INVOICES_QUERY_KEYS`: `all`, `list`, `detail`, `scopedAll(scope)`, `scopedList(scope, filters)`, `scopedDetail(scope, id)`, `scopedLibraries(scope)`.

## 6. Mutation Inventory & Idempotency
- `createBillingInvoice` (`POST /`): `createKeyRef` initialized per intent via `resetCreateIntent()`, reused on retry, cleared on `onSuccess`.
- `issueCreditNote` (`POST /credit-notes`): `creditNoteKeyRef` initialized per intent via `resetCreditNoteIntent()`, reused on retry, cleared on `onSuccess`.
- `updatePaymentFailurePolicy` (`PUT /failure-policy`): `idempKeyRef` initialized per intent via `resetSaveIntent()`, reused on retry, cleared on `onSuccess`.
- Zero optimistic updates on financial mutations.

## 7. Permissions & Role Rules
- Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`). Server enforces RBAC independently.

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, session-scoped query keys).
- Local transient state: React state inside `PageClient` and modal form hooks.
- Zero API response caching in Zustand or Context.

## 9. Offline & Reconnect Behavior
- Errors display inline banner with Retry button and deduplicated toast IDs (`superadmin:billing_invoices:*`).

## 10. Security & PII Rules
- Formula-safe CSV neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`).
- HTML escaping in Excel `.xls` and print window statements (`popup.opener = null`, `noopener,noreferrer`).
- Zero `console.log`, zero secrets, zero raw `fetch`/`axios`.

## 11. Accessibility Requirements
- All 4 modals use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `useSuperadminBillingInvoicesModalA11y` (`Tab`/`Shift+Tab` focus trap, focus restoration, `Escape` dismissal, dirty `beforeunload` warning), `z-30` stacking (below `z-40` popovers), and `bg-overlay` surface.
- Explicit `htmlFor`/`id` bindings across create-invoice, credit-note, and failure-policy forms.
- Interactive KPI cards use semantic `<button aria-pressed>` and `<progress>` bars.
- Browser axe-core / 200% zoom / 7-viewport visual audit: `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None on client; auto-invoice backend job triggered through explicit user modal flow.

## 13. Feature Flags
- None required by supplied scope.

## 14. Cache Invalidation
- Successful invoice create / credit note mutations invalidate `scopedAll(scope)`.
- Successful failure policy update invalidates `[...scopedAll(scope), 'failure-policy']`.

## 15. Async States & Error Boundaries
- Route boundaries: `loading.tsx`, `error.tsx`, `not-found.tsx`.
- Section boundaries: `SuperadminBillingInvoicesSectionBoundary` wraps KPI cards and semantic table.

## 16. Formatting & Localization
- Currency formatted via module-local `FormatCurrency()` using active `next-intl` `useLocale()`.
- Legacy locale filenames `superadmin_billing_overview_{en,hi}.json` retained because `ConfirmHookContract.test.tsx` imports them directly.
- All 122 `SUPERADMIN_BILLING.INVOICES.*` EN/HI keys synced into both local `locales/` and `src/lib/locales/superadmin_merged_{en,hi}.json` (verified by `repo-contracts-parity.test.ts`).

## 17. Data Table & Interactive Controls
- `SuperadminBillingInvoicesSemanticTable` with sorting, pagination, `displayValue()` fallback, filtered/unfiltered `EmptyState`, and stable row keys.
- `FilterBar` with search (300ms debounced in `PageClient`), status filter, method filter, reset button, CSV/Excel/Print exports.

## 18. Form Validation & DTO Parity
- `CreateInvoiceModal` and `CreditNoteModal` use React Hook Form v7 + `zodResolver` (`SUPERADMIN_CREATE_INVOICE_FORM_SCHEMA`, `SUPERADMIN_CREDIT_NOTE_SCHEMA`) with clickable submit, first-invalid auto-scroll/focus, `NaN`-safe `setValueAs`, and dirty-close confirmation (`useSuperadminBillingInvoicesConfirm` + `beforeunload`).
- `PaymentFailureRulesModal` validates bounds via `SUPERADMIN_FAILURE_POLICY_SCHEMA` with dirty-close confirmation (`useSuperadminBillingInvoicesConfirm` + `beforeunload`).
- `legalName` `maxLength={120}`, `phone` `maxLength={30}` aligned to `SuperadminBillingInvoicesCreateRequestSchema`; Credit Note notes combined within backend `500`-character `reason` limit.

## 19. Migration & Rollback
- Atomic source edits restricted to `superadmin_billing/billing_invoices/`; rollback via git checkout of submodule directory.

## 20. Standalone Run, Mock & Test Harness
- Harness: `tests/harness/SuperadminBillingInvoicesHarness.tsx` + `tests/harness/bootstrap.ts`.
- Scenarios: `mocks/scenarios/superadmin_billing_invoices.scenarios.ts`.
- Tests: 16 test files including `SuperadminBillingInvoicesAuditRegressions.test.ts`.

## 21. Known Contract Gaps & Deferred Items
- **Legacy locale filenames:** `superadmin_billing_overview_{en,hi}.json` kept for existing `ConfirmHookContract.test.tsx` import compatibility.
- **Payment failure conditions prose:** The 9 static policy condition summary cards inside `PaymentFailureRulesModal` remain English reference text (all modal chrome, headers, inputs, and buttons are EN/HI localized).
- **Host/browser runtime checks:** Live 401/403 E2E, Playwright, axe-core, 7-viewport screenshots, 200% zoom, and cookie/CSRF transport checks are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Deliverables & Version History
- **V1 (RBG 6):** Split `billing_invoices` out of `billing_overview`.
- **V2 (2026-12-19 Enterprise Audit & Repair):**
  - Removed barrel re-export `printSuperadminInvoicesRoster` from `ExportUtils.ts`; `PageClient.tsx` imports directly from `PrintUtils.ts`.
  - Extracted `utils/SuperadminBillingInvoicesMappers.ts` & `hooks/useSuperadminBillingCreateInvoiceForm.ts`; fixed `SIZE>300` (`CreateInvoiceModal.tsx` 325→<215) & `SIZE>150` (`useSuperadminBillingInvoices.ts` 163→122).
  - Removed role-bucket cross-imports with leaf-local `Envelope.ts`, `SectionBoundary.tsx`, `loading.tsx`, and `scopedAll`/`scopedList`/`scopedDetail`/`scopedLibraries` query keys.
  - Fixed retry-safe idempotency key reuse across `useSuperadminBillingInvoices.ts` and `useSuperadminPaymentFailurePolicy.ts`.
  - Fixed `Z50_MODAL_HAZARD` across all 4 modals (`z-30`, `bg-overlay`, `Escape`, `aria-labelledby`), fixed `text-secondary`/`text-primary` tokens, added `htmlFor`/`id` bindings, aligned `legalName`/`phone`/`notes` DTO limits.
  - Replaced dynamic `sa-w-${}` bars with semantic `<progress>` and wired Rule 70 interactive KPI filters.
  - Added `SuperadminBillingInvoicesAuditRegressions.test.ts` and regenerated `theme_contract.md` (29 verified tokens).
- **V3 (2026-12-24 Unit 03 Combined FE+BE Audit & Repair):**
  - Fixed financial GST rounding bug: `computeInvoiceGstSplit` uses exact integer paise `BigInt` basis-points math matching backend `computeGstSplit` (both live preview in `useSuperadminBillingCreateInvoiceForm` and `buildInvoiceFromFormValues`, plus paise fallback in `InvoiceDetailModal` and `PrintHtml`).
  - Replaced generic `throw new Error` with `BillingInvoicesRequestError` in `api.ts`, `useSuperadminBillingInvoiceLibraries.ts`, and `useSuperadminPaymentFailurePolicy.ts`.
  - Preserved untouched DB failure-policy flags (`retryIntervalHours`, `autoSuspendOnFinalFailure`, `notifyWhatsappOnFailure`, `notifyEmailOnFailure`) on save.
  - Added `id`/`name` attrs + `min-h-11` (`44px`) touch targets on `FilterBar`, pagination `<select>`, and modal close buttons; added `aria-sort` on `SemanticTable`.
  - Added status-aware `401/403/404/timeout` load error banner in `PageClient`, graceful `balanceDue === 0` UX + `expectedRevision` forwarding in `CreditNoteModal`, `FormatCurrency` + localized status badges + PDF non-ASCII `try/catch` in `TableColumns`/`InvoiceDetailModal`, localized 7 condition cards in `PaymentFailureRulesModal`, and 4 distinct status badge colors in `ExportUtils`/`PrintUtils`/`PrintHtml`.
  - Synced all `218` `SUPERADMIN_BILLING.INVOICES` EN/HI keys into `superadmin_merged_{en,hi}.json`.
