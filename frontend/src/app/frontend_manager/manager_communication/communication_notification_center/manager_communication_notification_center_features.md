---
feature: "manager_communication_notification_center"
owner_role: "manager"
domain: "manager_communication"
route: "/frontend_manager/manager_communication/communication_notification_center"
api_prefix: "/api/v1/manager/communication/notifications"
module_version: 2
api_contract_source: "backend-controller-verified"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_verification: "DEFERRED_TO_HOST_RUNTIME (live runtime waived by user)"
---

# manager_communication_notification_center — Feature Contract

## 1. Scope and Non-Scope

Owns the **Notification Center** workflow for the Manager role at `/frontend_manager/manager_communication/communication_notification_center`: viewing/filtering/marking-read/dismissing system notifications, composing and dispatching member notifications via WhatsApp/SMS/Email, reviewing/filtering/exporting/resending notification history, and generating printable A4 noticeboard flyers.

Non-scope: backend persistence/auth enforcement, external provider SMS/Email/WhatsApp delivery engines, and sibling communication modules (`communication_complaints`, `communication_whatsapp_logs`, `communication_whatsapp_templates`).

## 2. Screen Inventory

- Entry: `page.tsx` → `components/ManagerCommunicationNotificationCenterMain.tsx` → `components/manager_communication_notification_center_views/ManagerCommunicationNotificationCenterPage.tsx`.
- Tabs (all wrapped in `ManagerCommunicationNotificationCenterSectionErrorBoundary`):
  - **My Notifications**: `MyNotificationsSection.tsx`, `AlertCard.tsx`
  - **Member Notifications (Compose)**: `NotificationDraftForm.tsx`, `ChannelPicker.tsx`, `QuickTemplates.tsx`
  - **Notification History**: `NotificationHistorySection.tsx`, `HistoryToolbar.tsx`, `HistoryColumns.tsx`, `NativeTable.tsx`, `HistoryInspectModal.tsx`
- Modal: `FlyerModal.tsx`, `FlyerSidebar.tsx`, `FlyerPreview.tsx`, `FlyerTemplates.ts`
- States: `LoadingState.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.

## 3. Navigation Contract

- Owning leaf: `src/app/frontend_manager/manager_communication/communication_notification_center/`
- Canonical URL config: `config/manager_communication_notification_center.url_config.ts` exporting ONLY `MANAGER_COMMUNICATION_NOTIFICATION_CENTER_ROUTES` and `MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API`.

## 4. API Contract

Verified backend prefix: `/api/v1/manager/communication/notifications` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

- `GET /api/v1/manager/communication/notifications` (`LIST`, optional `limit=100`, `branchId`)
- `GET /api/v1/manager/communication/notifications/member-options` (`MEMBERS_DIRECTORY`, optional `branchId`)
- `GET /api/v1/manager/communication/notifications/quick-templates` (`QUICK_TEMPLATES`)
- `POST /api/v1/manager/communication/notifications` (`SEND`, `CreateManagerNotificationDto`, `Idempotency-Key`, returns 201)
- `PATCH /api/v1/manager/communication/notifications/:id/read` (`MARK_READ(id)`, `Idempotency-Key`, returns 200)
- `POST /api/v1/manager/communication/notifications/clear-all` (`CLEAR_ALL`, optional `branchId`, `Idempotency-Key`, returns 200)
- `DELETE /api/v1/manager/communication/notifications/:id` (`DISMISS(id)`, `Idempotency-Key`, returns 200)

## 5. Query Key Registry

- `api/manager_communication_notification_center.query_keys.ts`: `MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS`
- Scoped tuple: `['manager', 'communication', 'notification_center', tenantId, branchId, userId, ...]`.

## 6. Mutation Inventory

- `sendManagerNotification` (`POST SEND`, UUIDv4 `Idempotency-Key`)
- `markManagerNotificationRead` (`PATCH MARK_READ(id)`, UUIDv4 `Idempotency-Key`)
- `clearAllManagerNotifications` (`POST CLEAR_ALL`, UUIDv4 `Idempotency-Key`)
- `dismissManagerNotification` (`DELETE DISMISS(id)`, UUIDv4 `Idempotency-Key`)

## 7. Permissions and Role Rules

- Backend guards enforce role and tenant/branch isolation (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- Frontend maps `401/403/404/409/429/5xx` and `INVALID_RESPONSE_SCHEMA` to localized `manager.manager_notification_center.errors.*` keys.

## 8. State Ownership

- Server state: TanStack Query v5 (`hooks/useManagerCommunicationNotificationCenterData.ts` and `hooks/useManagerCommunicationNotificationCenterQueries.ts`) — zero `keepPreviousData`, zero `queryFn` toasts.
- Form state: React Hook Form v7 + Zod (`zodResolver`).
- UI/filter/modal state: local React state with 300ms debounced search (`useManagerNotificationCenterDebounce`).
- No Zustand store required.

## 9. Offline and Reconnect Behavior

- Zero `localStorage`/`sessionStorage` business persistence.
- API failures display explicit localized error alerts with Retry; zero mock fallbacks in production.

## 10. Security and PII Rules

- Member phones masked in recipient combobox via `maskNotificationPhone`.
- Removed fabricated helpline `+91 9876543210` and fake ref `042` from printable flyer.
- Removed fake message body synthesis in `HistoryInspectModal` — displays verified `row.message` via `displayValue`.
- Removed fake `"Take Action"` success toast in `AlertCard` — wired directly to real `mark as read` mutation.
- CSV export neutralizes formula injection (`escapeNotificationCsvCell`).
- Zero raw backend error leaks, zero `dangerouslySetInnerHTML`.

## 11. Accessibility Requirements

- Modals use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `z-30 bg-overlay shadow-dialog`, scroll lock, Escape dismissal, focus trap/restoration.
- Touch targets `min-h-11` (44px).
- `AlertCard` toggle converted from clickable `<article>` to accessible `<button aria-expanded>`.
- Flyer sidebar customizer inputs all linked via `htmlFor`/`id`.
- Transitions/animations gated with `motion-safe:`.

## 12. Background Tasks

- Zero polling loops/workers. Only cleanup-guarded short UI timeouts (print/copy/feedback) and 1000ms Blob URL revoke.

## 13. Feature Flags

- None used in this submodule.

## 14. Cache Invalidation

- All mutations invalidate `MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(scope)` on server success.

## 15. Migration and Rollback

- Split `useManagerCommunicationNotificationCenterData.ts` (`260L`) into `Data.ts` + `Queries.ts` + `Helpers.ts`.
- Moved `SystemNotificationItem` & `NotificationQuickTemplate` types out of component files into `types/`.
- Replaced 655L Tailwind v4 CSS with lean Tailwind v3.4.14 safe semantic CSS.

## 16. Test Coverage Map

- `tests/ManagerCommunicationNotificationCenterApiContract.test.ts`
- `tests/ManagerCommunicationNotificationCenterDisplayValue.test.ts`
- `tests/ManagerCommunicationNotificationCenterFlyerModal.test.tsx` (EN + HI + no fake phone + copy + print timer)
- `tests/ManagerCommunicationNotificationCenterQueryKeys.test.ts` (scoped tuple)
- `tests/ManagerCommunicationNotificationCenterHandlersAndHelpers.test.ts` (MSW 5 scenarios + CRUD + masking + CSV formula + error keys)
- `tests/harness/bootstrap.ts`, `tests/harness/ManagerCommunicationNotificationCenterHarness.tsx`

## 17. Architecture Exceptions

- None in module code. Read-only host `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, and auto `Accept-Language`.

## 18. Known Contract Gaps

- `http-status-codes` package is not installed in repo; module uses typed `MANAGER_NOTIFICATION_CENTER_HTTP_STATUS` `const` map.
- Live backend/browser E2E runtime verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Rule 11 URL config (`_ROUTES` & `_API` only): **PASS**
- Strict `@/` imports, zero barrels, zero sibling/cross-role imports: **PASS**
- Zero raw `fetch`/`axios`, zero `any`, zero `console.*`, zero `TODO`/`FIXME`: **PASS**
- Tailwind v3.4.14 native semantic utility classes (standalone CSS removed), zero raw hex/`rgba()`: **PASS**
- Line ceilings (`comp<=300`, `hook<=150`, `util<=120`, `api/type/schema<=200`): **PASS**
- EN/HI locale parity synced to `manager_merged_{en,hi}.json`: **PASS**
- Standalone `tsc` (`TSC EXIT: 0`) & Vitest suite: verified per run output.
- Live runtime verification: `DEFERRED_TO_HOST_RUNTIME` (user waived).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/scenarios/manager_communication_notification_center.scenarios.ts` (5 canonical scenarios), `mocks/manager_communication_notification_center_handlers/ManagerCommunicationNotificationCenterHandlers.ts` (GET/POST/PATCH/DELETE).
- Run tests: `npx vitest run "src/app/frontend_manager/manager_communication/communication_notification_center/tests"`

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_communication/communication_notification_center/`
- Host contracts: `contracts/host-stubs.d.ts` (7 approved host infra contracts).
- Locale namespace: `manager.manager_notification_center`.

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Removed standalone `ManagerCommunicationNotificationCenterManager_notification_center.css` (which referenced undefined `--bg-card`/`--border` vars) + dir; migrated all 10 components and `useData.ts` to native Tailwind v3 semantic utilities; added `formatNotificationLocalIsoDate()` for CSV filename; mapped `MANAGER.NOTIF.*`, `IDEMPOTENCY.*`, and `BAD_REQUEST` in `resolveNotificationCenterErrorKey`; bumped clear-search button to `min-h-11 min-w-11` (`44px`); expanded `HandlersAndHelpers.test.ts`.
- v2 (2026-12-19): Full source audit, scoped query keys & `branchId` forwarding, hook/util/type splits, Tailwind v3 CSS rewrite, fake data/action removals, PII masking, CSV formula safety, WCAG 2.2 AA dialogs/cards/forms, EN/HI parity, MSW handlers + Vitest coverage + standalone `tsc` check.
