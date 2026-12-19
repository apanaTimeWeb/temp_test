---
feature: "superadmin_subscriptions_active_subscribers"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-19"
last_verified_commit: "workspace-source-audit"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_DEFERRED"
---

# subscriptions_active_subscribers — Feature Specification

## 1. Scope and Non-Scope
- **Scope:** Independently refreshable Active Subscribers directory, real-time KPI status filters, CSV/Excel/Print exports, and Bulk WhatsApp broadcast/campaign-batch logging workflow at `/superadmin/superadmin_subscriptions/subscriptions_active_subscribers`.
- **Non-scope:** Sibling subscription lifecycle management (`subscriptions_overview`), pricing plan catalog CRUD (`plans_pricing_catalog`), and host-level auth cookie/CSRF transport.

## 2. Screen Inventory
- Route entry: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- Route adapter: `components/SuperadminSubscriptionsActiveSubscribersScreen.tsx`
- Main screen: `components/SuperadminSubscriptionsActiveSubscribersPageClient.tsx`
- Owned sub-components: `Kpis`, `FilterToolbar`, `Columns`, `SemanticTable`, `Pagination`, `EmptyState`, `ListSkeleton`, `ErrorFallback`, `SectionBoundary`, `SuperadminSubscriptionsBulkWhatsAppModal`, `SuperadminSubscriptionsBulkWhatsAppQueue`

## 3. Navigation Contract
- Canonical route: `/superadmin/superadmin_subscriptions/subscriptions_active_subscribers`.
- `config/superadmin_subscriptions_active_subscribers.url_config.ts` exports **exactly two** typed objects: `SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTES` and `SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API`.

## 4. API Contract (Verified 1:1 Backend Pair)
- **Backend pair:** `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers`
- `GET /api/v1/superadmin/subscriptions/active-subscribers` — `SuperadminSubscriptionsActiveSubscribersQueryQueryController.list`
  - Query params aligned to `SuperadminActiveSubscribersFilterDto`: `search` (max 120), `status` (`Paid` | `Due Soon` | `Overdue` | `ALL`), `plan` (max 80), `cycle` (`Monthly` | `Yearly` | `ALL`), `page` (min 1), `limit` (1–100, default 20).
- `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch` — `SuperadminSubscriptionsActiveSubscribersQueryCommandController.dispatchWhatsapp`
  - Protected by `SuperadminIdempotencyInterceptor`. Payload aligned to `SuperadminActiveSubscribersBulkWhatsappDispatchRequestDto`: `subscriberIds` (1–200), `templateKey` (max 80), `message` (1–1000), `includeOverdueOnly` (boolean).

## 5. Query Key Registry
- `api/superadmin_subscriptions_active_subscribers.query_keys.ts` exports `scopedAll`, `scopedList`, and `scopedDetail` incorporating `tenantId`, `branchId`, and `userId` from `getCurrentUser('superadmin')`, plus legacy `all`/`lists`/`list`/`details`/`detail` helpers.

## 6. Mutation Inventory
- `dispatchSubscribersWhatsapp`: Sends `Idempotency-Key: UUIDv4` (one key per user intent, reused on retry, cleared on success) and requires confirmation via `useSuperadminSubscriptionsActiveSubscribersConfirm()`. No optimistic updates.

## 7. Permissions and Role Rules
- Backend enforces `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)` with permissions `superadmin.subscriptions.active_subscribers.view` and `superadmin.subscriptions.active_subscribers.whatsapp_dispatch`.

## 8. State Ownership
- **Server state:** TanStack Query v5 (`useSuperadminSubscriptionsActiveSubscribers`) with `keepPreviousData`.
- **URL state:** `useSuperadminSubscriptionsActiveSubscribersUrlState` syncs `search`, `plan`, `status`, `cycle`, `page`, and `limit` with URL query params and applies 300ms debounce via `useSuperadminSubscriptionsActiveSubscribersDebounce`.
- **Local transient UI state:** Bulk WhatsApp modal open/template/selection/queue progress state.

## 9. Offline and Reconnect Behavior
- Displays safe inline error banner with localized Retry action on failed queries and deduplicated error toasts. No offline mutation queue is implemented.

## 10. Security and PII Rules
- Excel export escapes all HTML cell values (`escapeHtml`) to prevent XSS.
- CSV export escapes formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Popups opened for WhatsApp Web and Print explicitly set `opener = null` (`noopener,noreferrer`).
- No credentials, tokens, or business records are persisted to `localStorage`/`sessionStorage`.

## 11. Accessibility Requirements
- Semantic HTML tables with `scope="col"`, keyboard-dismissible (`Escape`) modals, `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-invalid`, `role="alert"` inline validation errors, `aria-pressed` interactive KPI filters, semantic `<progress>` bar, and `min-h-10` / `min-h-11` touch targets.
- Live browser axe-core, 7-viewport visual audit, and 200% zoom testing remain `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks
- None.

## 13. Feature Flags
- None consumed directly by this submodule.

## 14. Cache Invalidation
- WhatsApp campaign dispatch is audit-logging only and does not mutate subscriber balances or payment status. No destructive cache overwrite occurs.

## 15. Migration and Rollback
- Leaf-local replacements (`Envelope.ts`, `Pagination.tsx`, `SectionBoundary.tsx`, `UrlState.ts`, `Debounce.ts`, `Columns.tsx`, `BulkWhatsAppQueue.tsx`) eliminated all role-bucket imports without changing route URLs or backend contracts.

## 16. Test Coverage Map
- `tests/SuperadminSubscriptionsActiveSubscribersAuditRegressions.test.ts` (Rule 11, Envelope unwrap, scoped query keys, XSS/CSV export safety, 300ms debounce)
- `tests/SuperadminSubscriptionsActiveSubscribersPreviewOnlyApiContract.test.ts` (live API endpoint & Zod schema parity)
- `tests/SuperadminSubscriptionsActiveSubscribersConfirmHookContract.test.tsx` (EN/HI confirm dialog & focus restoration)
- `tests/SuperadminSubscriptionsActiveSubscribersQueryKeys.test.ts`
- `tests/SuperadminSubscriptionsActiveSubscribersRouteContract.test.ts`
- `tests/RBG29_ActiveBranchContract.test.ts`
- `tests/SuperadminSubscriptionsActiveSubscribersAsyncStateContract.test.ts`
- `tests/SuperadminSubscriptionsActiveSubscribersDisplayValue.test.ts`
- `tests/SuperadminSubscriptionsActiveSubscribersMockScenarioCatalog.test.ts`
- `tests/SuperadminSubscriptionsActiveSubscribersScaleFixtureTiers.test.ts`
- `tests/SuperadminCanonicalMockScenarioHarness.test.tsx`

## 17. Architecture Exceptions & Notes
- Locale filenames remain `locales/superadmin_subscriptions_overview_{en,hi}.json` to preserve compatibility with `SuperadminSubscriptionsActiveSubscribersConfirmHookContract.test.tsx`; 88 new EN/HI keys were added and synced into `src/lib/locales/superadmin_merged_{en,hi}.json`.
- `contracts/host-stubs.d.ts` uses the repo-compatible `HostApiSuccess<T> | HostApiFailure` union to prevent global declaration merge conflicts across sibling submodules.
- `activeTab = 'Active Subscribers' as const` is preserved to satisfy `RBG29_ActiveBranchContract.test.ts` without unused React state.

## 18. Known Contract Gaps / Deferred Runtime Checks
- `DEFERRED_TO_HOST_RUNTIME`: Browser axe-core audit, 7-viewport visual screenshots (320px–1920px), 200% zoom, live authenticated 401/403 E2E, and host cookie/CSRF verification.
- `plan` filter dropdown options are derived dynamically from the currently loaded backend records (no cross-module call to `/plans`). If a full distinct plan facet list is ever required server-side, add it to the `active-subscribers` backend response DTO.

## 19. Formatting & Currency Rules
- Currency values are formatted through module-local `formatSuperadminSubscriptionsMajorPreviewCurrency(..., 'INR', locale)`.
- Renewal dates are formatted with `Intl.DateTimeFormat(locale, { dateStyle: 'medium' })`.
- Nullable values render via module-local `displayValue()`.

## 20. Modal & Dialog Safety
- Modal overlay uses `z-30` (below popovers at `z-40`) and semantic `bg-overlay` / `bg-overlay-backdrop`.
- Bulk WhatsApp campaign logging requires explicit confirmation via `useSuperadminSubscriptionsActiveSubscribersConfirm()`.

## 21. Design System Compliance
- Uses semantic tokens (`bg-card`, `bg-surface`, `bg-overlay`, `border-border`, `text-text-primary`, `text-text-secondary`, `text-danger-text`, `text-success-text`, `ring-focus-ring`) with `motion-safe:` guards.
- Exact live token provenance is recorded in `superadmin_subscriptions_active_subscribers_theme_contract.md`.

## 22. Deliverables & Audit History
- V1: Initial extraction of Active Subscribers route.
- V2 (2026-12-19): Full source audit & repair — removed illegal 3rd URL config export, eliminated all role-bucket cross-imports, fixed Excel XSS & CSV formula injection, removed hardcoded plan options & fake KPI bars, added interactive KPI status filters, URL query-param sync with 300ms debounce, session-scoped query keys, `SectionBoundary` error boundaries, `useConfirm()` on batch dispatch, EN/HI localization synced to merged bundles, and regression tests.
