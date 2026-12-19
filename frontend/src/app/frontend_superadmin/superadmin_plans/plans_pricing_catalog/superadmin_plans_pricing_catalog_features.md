---
feature: "superadmin_plans_pricing_catalog"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-source-audit"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_DEFERRED"
---

# plans_pricing_catalog — Feature Specification

## 1. Scope and Non-Scope
- **Scope:** Independently refreshable SaaS Pricing Plans Catalog at `/superadmin/superadmin_plans/plans_pricing_catalog` supporting live paginated reads, billing-cycle display toggle (monthly / 6-month / annual), URL-synced server search & tier filtering, and idempotent plan creation/update with ETag `If-Match` revision protection.
- **Non-scope:** Promotions/coupons (`plans_promotions`), tenant subscription assignments (`subscriptions_overview`), and host cookie/CSRF transport.

## 2. Screen Inventory
- Route entries: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- Screen adapter: `components/SuperadminPlansPricingCatalogScreen.tsx`
- Main screen: `components/SuperadminPlansPricingCatalogPageClient.tsx`
- Sub-components: `HeaderKpis`, `TierCards`, `Modal`, `ModalLimits`, `ModalFeatures`, `ListSkeleton`, `ErrorFallback`, `SectionBoundary`

## 3. Navigation Contract
- Canonical route: `/superadmin/superadmin_plans/plans_pricing_catalog`.
- `config/superadmin_plans_pricing_catalog.url_config.ts` exports **strictly two** typed objects: `SUPERADMIN_PLANS_PRICING_CATALOG_ROUTES` and `SUPERADMIN_PLANS_PRICING_CATALOG_API`.

## 4. API Contract (Verified 1:1 Backend Pair)
- **Backend pair:** `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog`
- `GET /api/v1/superadmin/plans/catalog` — `SuperadminPlansPricingCatalogQueryController.list`
  - Params aligned to `PlanCatalogFilterSchema`: `page`, `limit` (1–100), `search` (max 100), `tierType` (`Starter` | `Professional` | `Enterprise` | `Custom`).
- `GET /api/v1/superadmin/plans/catalog/:id` — `QueryController.detail`
- `POST /api/v1/superadmin/plans/catalog` — `CommandController.create` (`Idempotency-Key: UUIDv4`)
- `PUT /api/v1/superadmin/plans/catalog/:id` — `CommandController.replace` (`Idempotency-Key: UUIDv4` + `If-Match: "<revision>"`)
- **Critical P0 fix (V2):** `buildPlanCreatePayload` previously emitted uppercase enums (`DAILY`, `DEDICATED`, `STARTER`), which violated backend `PlanCreateRequestSchema`. Fixed to emit exact backend title-case enums (`Daily|Weekly|Realtime`, `Standard|Priority|Dedicated 24/7`, `Starter|Professional|Enterprise|Custom`).

## 5. Query Key Registry
- `api/superadmin_plans_pricing_catalog.query_keys.ts` exports `scopedAll`, `scopedList`, and `scopedDetail` incorporating `tenantId`, `branchId`, and `userId` from `getCurrentUser('superadmin')`, plus legacy helpers.

## 6. Mutation Inventory
- `createPricingPlan` & `updatePricingPlan`: Send `Idempotency-Key: UUIDv4` (single-intent ref reused on retry, cleared on success) and `If-Match` revision header for updates. No optimistic updates.

## 7. Permissions and Role Rules
- Backend enforces `CorePlatformJwtGuard` and `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`.

## 8. State Ownership
- **Server state:** TanStack Query v5 (`useSuperadminPlansPricingCatalog`) with `keepPreviousData`.
- **URL state:** `useSuperadminPlansPricingCatalogUrlState` syncs `search`, `tierType`, and `page` with URL query params and applies 300ms debounce.
- **Form state:** React Hook Form v7 + Zod (`useSuperadminPlansPricingCatalogModalForm`) with `setValueAs` handling optional blank numeric inputs cleanly.

## 9. Offline and Reconnect Behavior
- Displays safe inline error banner with localized Retry button and deduplicated error toast.

## 10. Security and PII Rules
- No browser storage persistence, no secrets, strict Zod runtime parsing of API responses.

## 11. Accessibility Requirements
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` dismiss with unsaved-changes confirm, `aria-pressed` cycle & tier toggles, `aria-invalid` + `role="alert"` inline validation, `htmlFor`/`id` label bindings, `min-h-10` / `min-h-11` touch targets, `motion-safe:` guards.
- Live browser axe-core, 7-viewport visual screenshots, and 200% zoom remain `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None.

## 13. Feature Flags
- None consumed directly.

## 14. Cache Invalidation
- Successful create/update invalidates `SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.scopedAll(scope)`.

## 15. Migration and Rollback
- Leaf-local `Envelope.ts`, `Debounce.ts`, `UrlState.ts`, `SectionBoundary.tsx`, and `ListSkeleton` eliminated all role-bucket imports.

## 16. Test Coverage Map
- `tests/SuperadminPlansPricingCatalogAuditRegressions.test.ts` (Rule 11 exports, exact backend title-case enum parity in `buildPlanCreatePayload`, `Envelope` unwrap, scoped query keys, 300ms debounce)
- `tests/SuperadminPlansPricingCatalogPreviewOnlyApiContract.test.ts`
- `tests/SuperadminPlansPricingCatalogConfirmHookContract.test.tsx`
- `tests/SuperadminSaaSPlansCatalogFullCapabilities.test.ts`
- `tests/RBG28_ActiveBranchContract.test.ts`
- Plus async-state, display-value, mock-scenario, query-keys, route, and scale-fixture tests.

## 17. Architecture Exceptions & Notes
- Locale filenames remain `locales/superadmin_subscriptions_overview_{en,hi}.json` to preserve `ConfirmHookContract.test.tsx`.
- `contracts/host-stubs.d.ts` uses the repo-compatible `HostApiSuccess<T> | HostApiFailure` signature.
- `activeTab = 'pricing' as const` is retained to preserve `RBG28_ActiveBranchContract.test.ts`.

## 18. Known Contract Gaps / Deferred Runtime Checks
- `DEFERRED_TO_HOST_RUNTIME`: Browser axe-core, 7-viewport visual screenshots, 200% zoom, live 401/403 E2E, and host cookie/CSRF verification.

## 19. Formatting & Currency Rules
- Currency formatted via module-local `formatSuperadminSubscriptionsMajorPreviewCurrency(..., 'INR', locale)`.
- Nullable quotas render via `displayValue()` without inventing fake credits/storage values.

## 20. Modal & Dialog Safety
- Overlay uses `z-30` and semantic `bg-overlay` / `bg-overlay-backdrop`.
- Dirty modal dismissal prompts via `useSuperadminPlansPricingCatalogConfirm()`.

## 21. Design System Compliance
- Repo uses Tailwind v3.4.14 semantic tokens with `motion-safe:` guards. Exact token citations in `superadmin_plans_pricing_catalog_theme_contract.md`.

## 22. Deliverables & Audit History
- V1: Initial extraction of Pricing Catalog route.
- V2 (2026-12-19): Fixed P0 backend enum mismatch (`buildPlanCreatePayload`), removed illegal 3rd URL config export, eliminated role-bucket cross-imports, fixed `z-50` & `motion-safe:` hazards, fixed optional numeric `NaN` parsing, removed fake quota/storage fallbacks, added URL-synced server search/tier filtering (300ms debounce), session-scoped query keys, `SectionBoundary`, unsaved-changes guard, EN/HI localization synced to merged bundles, and regression tests.
