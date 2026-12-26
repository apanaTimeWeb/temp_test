---
feature: "admin_finance_referrals"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Finance Referrals — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_finance/finance_referrals`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-controllers/admin-finance-referrals-{query,command}.controller.ts`
- Non-scope: payments ledger, refunds, auto-suspend, security deposits, and other sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminFinanceReferralsMain.tsx` (`AdminErrorBoundary`) → `components/AdminFinanceReferralsPage.tsx`.
- Boundary routes: `layout.tsx`, `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**28 executable files** — cohesive parent-child `admin_referrals` / `admin_referral_payout_vouchers` aggregate: 2 core flows [referrals CRUD + payout vouchers] plus 8 print/CSV/Excel/WhatsApp/format utilities; NOT 3+ independent entity lifecycles so Rule 0I sibling split is not required).
  - `components/` (12): `AdminFinanceReferralsMain.tsx`, `AdminFinanceReferralsPage.tsx`, `AdminFinanceReferralsTimeHorizonBar.tsx`, `AdminFinanceReferralsKpiCards.tsx`, `AdminFinanceReferralsToolbar.tsx`, `AdminFinanceReferralsTable.tsx`, `AdminFinanceReferralsCreateButton.tsx`, `AdminFinanceReferralsCreateModal.tsx`, `AdminFinanceReferralsDeleteButton.tsx`, `AdminFinanceReferralsDeleteModal.tsx`, `AdminFinanceReferralsRedeemModal.tsx`, `AdminFinanceReferralPayoutVoucherModal.tsx`.
  - `hooks/` (2): `useAdminFinanceReferralsData.ts`, `useAdminFinanceReferralsMutations.ts`.
  - `api/` (2): `admin_finance_referrals.query_keys.ts`, `admin_finance_referrals.api.ts`.
  - `constants/` (1): `admin_finance_referrals.constants.ts`.
  - `schemas/` (1): `admin_finance_referrals.schemas.ts`.
  - `types/` (1): `AdminFinanceReferralsTypes.ts`.
  - `utils/` (8): `AdminFinanceReferralsFormat.ts`, `AdminFinanceReferralsLocale.ts`, `adminFinanceReferralsCsvExcel.ts`, `adminFinanceReferralsMapper.ts`, `adminFinanceReferralsPrintHtml.ts`, `adminFinanceReferralsWhatsapp.ts`, `formatAdminFinanceReferralsInr.ts`, `resolveAdminFinanceReferralsErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_FINANCE_REFERRALS_ROUTES.ROOT` (`/admin/admin_finance/finance_referrals`).
- Config file: `config/admin_finance_referrals.url_config.ts` (strictly exports only `ADMIN_FINANCE_REFERRALS_ROUTES` and `ADMIN_FINANCE_REFERRALS_API`).
- URL query params: `q`, `range`, `page`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/finance/referrals` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_FINANCE_REFERRALS_API.LIST` — `listReferrals` (`branchId`, `dateFrom`, `dateTo`, `search`, `limit`).
- `POST` `ADMIN_FINANCE_REFERRALS_API.ISSUE_VOUCHER(referralId)` — `issueVoucher` (`amountMinor`, `mode`, optional `utrReference`, `authorizedBy`, `notes`, required `Idempotency-Key` via `IdempotencyInterceptor`).
- Backend also exposes `POST /` (`createReferral`) owned by the same module.

## 5. Query Key Registry
- Registry: `api/admin_finance_referrals.query_keys.ts` (`ADMIN_FINANCE_REFERRALS_QUERY_KEYS`, `buildFinanceReferralsScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope financial data leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminFinanceReferralsData`, `useAdminFinanceReferralsMutations`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- Redeem modal (`AdminFinanceReferralsRedeemModal.tsx`): fee adjustment (with auto credit note) or Cash/UPI transfer (with UTR input), inline validation.
- Filters: date-range bar (`all` / `today` / `this_week` / `this_month` / `custom`), search, sort, pagination.

## 8. Mutations & Idempotency
- Voucher issuance uses `POST /api/v1/admin/finance/referrals/:id/vouchers` with per-intent UUIDv4 `Idempotency-Key` (`redeemKeyRef`), double-submit guard (`if (redeemMutation.isPending) return;`), and query invalidation on success.
- Zero optimistic financial writes before server confirmation.

## 9. Security & Privacy
- `assertApiSuccess()` preserves `errorCode`, `statusCode`, `requestId` on `ApiResponseError`.
- `resolveAdminFinanceReferralsErrorMessage()` blocks `>= 500`, `408`/`504`, `navigator.onLine === false`, raw uppercase backend error codes, and SQL/ORM/stack error leaks across query error banner, delete, and redeem mutation error toasts.
- `escapeReferralsExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`) on both headers and cells (preserving finite numbers).
- Print windows enforce `noopener,noreferrer` and `opener = null` with 5-entity `escapeReferralsHtml()`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`, `LOADING_REFERRALS`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_FINANCE_REFERRALS_ROUTES.ROOT`.
- `AdminFinanceReferralsMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- 15 `ADMIN_FINANCE_*` namespaces synced cleanly across submodule EN/HI and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`missHi=[]`, `missEn=[]`, `missMEn=[]`, `missMHi=[]`).
- Added 3 keys (`LOADING_REFERRALS`, `ERROR_NETWORK`, `ERROR_TIMEOUT`) in `ADMIN_FINANCE_REFERRALS` (`50/50`).

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-sort`, `aria-label`, `min-h-11` interactive targets, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive KPI grid, time-horizon bar, toolbar, desktop table + mobile card actions, and printable voucher modal.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced all invalid classes (`text-primary`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`) across components and boundary files.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_finance_referrals.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export, PDF & Print Caveats (Documented)
- Standalone HTML/CSS print leaderboard, payout voucher, and Excel helpers contain 25 hex color lines and 2 escaped `printWindow.document.write(...)` calls required for external print/Excel rendering.
- `utils/resolveAdminFinanceReferralsErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminFinanceReferralsEnhancements.test.tsx`).
- Isolated standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts` (zero wildcards).
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- Zero production mock fallbacks; standalone tests mock UI/network strictly inside `tests/`.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 (incl. `@/app/frontend_admin/lib/adminBranchContext` with optional `branchesError`, `hasResolvedBranches`, `refreshBranches`) without wildcard `@/components/ui/*`.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree.
- Unit 15 re-audit fixes (`2026-12-20`): `constants/admin_finance_referrals.constants.ts` uses `StatusCodes` (`http-status-codes`), `utils/adminFinanceReferralsCsvExcel.ts` uses local `formatLocalReferralsExportDate()` instead of UTC `.toISOString().slice(0, 10)`, `hooks/useAdminFinanceReferralsMutations.ts` fingerprints `redeemKeyRef` with `JSON.stringify({ backendId, body })` (including `utrReference`), and `components/AdminFinanceReferralsPage.tsx` enforces fail-closed `matchBranch` when `branch`/`branchId` is absent.
