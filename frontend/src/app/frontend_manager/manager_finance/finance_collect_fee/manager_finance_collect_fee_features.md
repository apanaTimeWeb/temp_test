---
feature: "manager_finance_collect_fee"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-17"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live runtime waived / DEFERRED_TO_HOST_RUNTIME)"
---
# manager_finance_collect_fee — Feature Contract

## 1. Scope and Non-Scope

Terminal owner for Manager Finance Fee Collection at `/frontend_manager/manager_finance/finance_collect_fee`. Owns debounced student combobox lookup, live student plan hydration, collection-type & billing-cycle calculator, composite itemized billing, coupon validation, RHF+Zod payment form with unsaved-changes guard and confirmation dialog, idempotent POST submission, thermal receipt preview, and post-payment modal with safe WhatsApp Web sharing and print.

Physical inventory: 63 total files, 32 counted business files (single cohesive multi-step fee collection workflow). Zero barrels, zero BOM, zero line-ceiling violations.

Non-scope: backend modifications (`backend/` is read-only), sibling modules, live browser/API runtime (explicitly waived).

## 2. Screen Inventory

- Route entry: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- URL config: `config/manager_finance_collect_fee.url_config.ts` exporting only `MANAGER_FINANCE_COLLECT_FEE_ROUTES` and `MANAGER_FINANCE_COLLECT_FEE_API`.
- Views: `Page`, `Header`, `StudentInfo`, `CollectionTypeCard`, `DurationSelector`, `CompositeCard`, `PaymentDetailsCard`, `PaymentInputs`, `DiscountsSection`, `ReceiptPreview`, `PostPaymentModal`, `EmptyState`, `LoadingState`.

## 3. Navigation Contract

- Owning leaf: `frontend_manager/manager_finance/finance_collect_fee/`.
- Canonical route: `/frontend_manager/manager_finance/finance_collect_fee`.

## 4. API Contract

Verified 1:1 against `manager-finance-collect-fee-query.controller.ts` & `manager-finance-collect-fee-command.controller.ts` (`@Controller('api/v1/manager/finance/collect-fee')`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

| Key | Method | Path | Notes |
|---|---|---|---|
| `STUDENT_LOOKUP` | `GET` | `/api/v1/manager/finance/collect-fee/lookup?q=...` | Debounced 300ms |
| `STUDENT_PLAN` | `GET` | `/api/v1/manager/finance/collect-fee/student/:studentId/plan` | `ParseUUIDPipe('4')` |
| `PAYMENT_MODES` | `GET` | `/api/v1/manager/finance/collect-fee/payment-modes` | Mode catalog |
| `VALIDATE_COUPON` | `GET` | `/api/v1/manager/finance/collect-fee/coupons/validate` | Coupon check |
| `COLLECT` | `POST` | `/api/v1/manager/finance/collect-fee` | UUIDv4 `Idempotency-Key` |

## 5. Query Key Registry

- `api/manager_finance_collect_fee.query_keys.ts`: `MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS` (tenant/branch/user scoped).

## 6. Mutation Inventory

- `submitManagerCollectFee`: `POST` with deterministic-per-intent UUIDv4 `Idempotency-Key` cached in `submitKeyRef` for retries, cleared on success, invalidates `MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope)`. Protected by confirmation dialog (`useManagerFinanceCollectFeeConfirm`).

## 7. Permissions and Role Rules

- Backend guards `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`. Client fails closed via `CollectFeeRequestError(statusCode, errorCode)`.

## 8. State Ownership

- Server state: `hooks/useManagerFinanceCollectFeeData.ts` (TanStack Query v5, no stale previous-data retention).
- Coupon state: `hooks/useManagerFinanceCollectFeeCoupon.ts` (extracted to keep `Page.tsx` under 300 lines).
- Pure mapping/error/phone helpers: `utils/ManagerFinanceCollectFeeMapper.ts`.
- Form state: RHF v7 + `zodResolver(managerFinanceCollectFeeDraftSchema)`.

## 9. Offline and Reconnect Behavior

- Fail-closed alert banner with localized error and Retry CTA; zero mock fallbacks in production.

## 10. Security and PII Rules

- Both `PostPaymentModal.tsx` and `ReceiptPreview.tsx` validate phones via `normalizeCollectFeePhone` (`>=10` digits), use `noopener,noreferrer`, and clear `popup.opener = null`.
- Receipt preview masks phones via `maskManagerCollectFeePhone`.
- Raw `res.message`/`err.message` never shown in UI toasts or banners.
- `error.tsx` logs via `logger.error`. Removed parent `ManagerLoader` import from `ReceiptPreview.tsx`.

## 11. Accessibility Requirements

- Keyboard-operable student `combobox` / `listbox` (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`, `aria-activedescendant`).
- Payment mode selector exposes `aria-pressed={mode === m}`.
- Post-payment modal uses `z-30`, Escape key handler, `useId()` `aria-labelledby`, and `min-h-11` buttons.
- Unsaved-changes guard protects in-app & browser navigation via accessible `alertdialog`.

## 12. Background Tasks

- None (300ms search debounce & 200ms blur timer both cleared on unmount).

## 13. Feature Flags

- None inside this leaf.

## 14. Cache Invalidation

- Successful fee collection invalidates `MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope)`.

## 15. Migration and Rollback

- Canonical leaf: `frontend_manager/manager_finance/finance_collect_fee/`.
- Host limitations: `http-status-codes` absent; `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 16. Test Coverage Map

- 13 co-located test files (`ApiContract`, `CompositeAndReceipt`, `ConfirmLocale`, `ContractClosure`, `DraftSchema`, `Formatting`, `Handlers` [new MSW + phone safety], `LoadingAndTheme`, `QueryKeys`, `SampleFixtureOwnership`, `SearchDebounce`, `UnsavedChangesGuard`, `UnsavedConfirmGuard`).

## 17. Architecture Exceptions

- None.

## 18. Known Contract Gaps

- Live backend/browser runtime verification explicitly waived (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Verified via `scan_u17.mjs` (18/18 checks = 0, `totalFiles: 63`, `countedBusinessFiles: 32`, `barrels: []`, `bom: []`, `lineViolations: []`), EN/HI parity (`manager_merged_{en,hi}.json`), `tsc` exit 0, and Vitest (`13/13` files).
- Sizing note: `countedBusinessFiles: 32` (single cohesive fee-collection checkout flow; documented as `⚠️` advisory).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_finance_collect_fee_handlers/ManagerFinanceCollectFeeHandlers.ts`, `mocks/scenarios/manager_finance_collect_fee.scenarios.ts`, `mocks/manager_finance_collect_fee_fixtures/ManagerFinanceCollectFeeComponentSampleFixtures.ts`.
- Command: `npx vitest run "src/app/frontend_manager/manager_finance/finance_collect_fee/tests"`.

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_finance/finance_collect_fee/`.
- Locale namespace: `manager.manager_collect_fee` synced to `src/lib/locales/manager_merged_{en,hi}.json`.
- Host stubs: `contracts/host-stubs.d.ts` aligned to 6 exact `src/lib/*` infra contracts.

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Replaced UTC `toISOString().slice(0, 10)` in `Page.tsx` and `ReceiptPreview.tsx` with `formatCollectFeeLocalIsoDate()` + added unit assertion; mapped `MANAGER.COLLECT_FEE.*`, `IDEMPOTENCY.*`, and HTTP `401/403/404/409/429/5xx` via `resolveCollectFeeErrorKey()` in `Mapper.ts` (80L ≤120L) wired from `useData.ts`.
- **v2 (2026-12-19, Unit 17 Audit):** Verified 5/5 backend endpoints 1:1; replaced 1,531-line Tailwind v4 legacy CSS dump with clean Tailwind v3.4.14 scoped stylesheet; removed `ManagerLoader` parent import; extracted `ManagerFinanceCollectFeeMapper.ts` and `useManagerFinanceCollectFeeCoupon.ts` (bringing both hook & `Page.tsx` under line ceilings); removed stale previous-data retention & raw error leaks; added `logger.error` in `error.tsx`; validated phones in both WA launchers; downgraded PostPaymentModal `z-50 → z-30` with Escape/focus/`min-h-11`; localized UI/modals/toasts with EN/HI parity; added MSW handlers & tests.
