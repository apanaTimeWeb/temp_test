---
feature: "superadmin_plans_promotions"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-source-audit"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_DEFERRED"
---

# plans_promotions — Feature Specification

## 1. Scope and Non-Scope
- **Scope:** Independently refreshable SaaS Promo Codes & Offers management at `/superadmin/superadmin_plans/plans_promotions` supporting live paginated queries, URL-synced search/active status filtering, interactive KPI status cards, idempotent promo creation/update with ETag `If-Match` revision protection, and confirmed activate/deactivate toggles.
- **Non-scope:** Pricing plan catalog (`plans_pricing_catalog`), invoices (`billing_invoices`), and host auth cookie/CSRF transport.

## 2. Screen Inventory
- Route entries: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- Screen adapter: `components/SuperadminPlansPromotionsScreen.tsx`
- Main screen: `components/SuperadminPlansPromotionsPageClient.tsx`
- Sub-components: `KpiGrid`, `CampaignList`, `CreateModal`, `EmptyState`, `ListSkeleton`, `ErrorFallback`, `SectionBoundary`

## 3. Navigation Contract
- Canonical route: `/superadmin/superadmin_plans/plans_promotions`.
- `config/superadmin_plans_promotions.url_config.ts` exports **strictly two** typed objects: `SUPERADMIN_PLANS_PROMOTIONS_ROUTES` and `SUPERADMIN_PLANS_PROMOTIONS_API`.

## 4. API Contract (Verified 1:1 Backend Pair)
- **Backend pair:** `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions`
- `GET /api/v1/superadmin/plans/promotions` — `SuperadminPlansPromotionsQueryController.list`
  - Query params aligned to `PromotionFilterSchema`: `page`, `limit` (1–100), `search` (max 64), `active` (`true`/`false`).
- `GET /api/v1/superadmin/plans/promotions/:id` — `QueryController.detail`
- `POST /api/v1/superadmin/plans/promotions` — `CommandController.create` (`Idempotency-Key: UUIDv4`)
- `PUT /api/v1/superadmin/plans/promotions/:id` — `CommandController.replace` (`Idempotency-Key: UUIDv4` + `If-Match: "<revision>"`)
- **Critical P0 fixes (V2):**
  - `discountPercent` previously sent string `"20.0000"`, failing backend `z.number().int().min(1).max(100).nullable()`. Fixed to send integer `number | null`.
  - `buildPromoTogglePayload` previously sent `maxUses: null`, failing backend `z.number().int().min(1).max(1_000_000)`. Fixed to send clamped non-null integer.

## 5. Query Key Registry
- `api/superadmin_plans_promotions.query_keys.ts` exports `scopedAll`, `scopedList`, and `scopedDetail` incorporating `tenantId`, `branchId`, and `userId` from `getCurrentUser('superadmin')`, plus legacy helpers.

## 6. Mutation Inventory
- `createPromotion` & `updatePromotion`: Send `Idempotency-Key: UUIDv4` (single-intent ref for form saves; unique key per toggle intent) and `If-Match` revision header on `PUT`. No optimistic updates.
- Activate/deactivate toggle requires confirmation via `useSuperadminPlansPromotionsConfirm()` (destructive styling on deactivate).

## 7. Permissions and Role Rules
- Backend enforces `CorePlatformJwtGuard` and `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`.

## 8. State Ownership
- **Server state:** TanStack Query v5 (`useSuperadminPlansPromotions`) with `keepPreviousData`.
- **URL state:** `useSuperadminPlansPromotionsUrlState` syncs `search`, `active`, and `page` with URL query params and applies 300ms debounce.
- **Form state:** Split into `useSuperadminPlansPromotionsForm` using React Hook Form v7 + Zod with `useSuperadminPlansPromotionsUnsavedChangesGuard`.

## 9. Offline and Reconnect Behavior
- Displays safe inline error banner with localized Retry button and deduplicated error toast.

## 10. Security and PII Rules
- No browser storage persistence, no secrets, strict Zod runtime parsing of API responses.

## 11. Accessibility Requirements
- Focus trap + focus restoration + `Escape` close on `CreateModal`, `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, `aria-pressed` interactive KPI & status filters, semantic `<progress>` bar, `aria-invalid` + `role="alert"` inline validation, `min-h-10` / `min-h-11` touch targets, `motion-safe:` guards.
- Live browser axe-core, 7-viewport visual screenshots, and 200% zoom remain `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None.

## 13. Feature Flags
- None consumed directly.

## 14. Cache Invalidation
- Successful create/update/toggle invalidates `SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedAll(scope)`.

## 15. Migration and Rollback
- Leaf-local `Envelope.ts`, `Debounce.ts`, `UrlState.ts`, `SectionBoundary.tsx`, `CampaignList.tsx`, `useSuperadminPlansPromotionsForm.ts`, and `ListSkeleton` eliminated all role-bucket imports and oversized files.

## 16. Test Coverage Map
- `tests/SuperadminPlansPromotionsAuditRegressions.test.ts` (Rule 11 exports, integer `discountPercent` & non-null `maxUses` payload parity, `Envelope` unwrap, scoped query keys, 300ms debounce)
- `tests/SuperadminPlansPromotionsPromoSchema.test.ts`
- `tests/SuperadminPlansPromotionsPreviewOnlyApiContract.test.ts`
- `tests/SuperadminPlansPromotionsConfirmHookContract.test.tsx`
- Plus currency-subunit, async-state, display-value, mock-scenario, query-keys, route, and scale-fixture tests.

## 17. Architecture Exceptions & Notes
- Locale filenames remain `locales/superadmin_billing_overview_{en,hi}.json` to preserve `ConfirmHookContract.test.tsx`.
- `SuperadminBillingPromoSchema` retains decimal percentage input acceptance (`20.5%`) to preserve `PromoSchema.test.ts`; `buildPromoCreatePayload` rounds to integer `1–100` to satisfy backend `PromotionCreateRequestSchema`.
- `contracts/host-stubs.d.ts` uses the repo-compatible `HostApiSuccess<T> | HostApiFailure` signature.

## 18. Known Contract Gaps / Deferred Runtime Checks
- `DEFERRED_TO_HOST_RUNTIME`: Browser axe-core, 7-viewport visual screenshots, 200% zoom, live 401/403 E2E, and host cookie/CSRF verification.

## 19. Formatting & Currency Rules
- Flat currency discounts formatted via module-local `FormatCurrency(minor, currency, locale)`.
- Expiry dates formatted via `Intl.DateTimeFormat(locale, { dateStyle: 'medium' })`.

## 20. Modal & Dialog Safety
- Overlay uses `z-30` and semantic `bg-overlay` / `bg-overlay-backdrop`.
- Dirty close and promo deactivation require `useSuperadminPlansPromotionsConfirm()`.

## 21. Design System Compliance
- Repo uses Tailwind v3.4.14 semantic tokens with `motion-safe:` guards. Exact token citations in `superadmin_plans_promotions_theme_contract.md`.

## 22. Deliverables & Audit History
- V1: Initial extraction of Promotions route.
- V2 (2026-12-19): Fixed P0 backend `discountPercent` string-vs-integer & `maxUses` nullability bugs, removed illegal 3rd URL config export, eliminated role-bucket cross-imports, split oversized `PageClient.tsx` (380→<220) & `useSuperadminPlansPromotions.ts` (189→<150), fixed `z-50`, `motion-safe:`, dynamic `sa-w-${percent}`, fake KPI bars, added confirmed toggle, URL-synced server search/active filters (300ms debounce), session-scoped query keys, `SectionBoundary`, EN/HI localization synced to merged bundles, and regression tests.
