# Admin Settings — Branches (`settings_branches`) Features

## Route & Module Ownership
- Canonical route: `/admin/admin_settings/settings_branches` (`ADMIN_SETTINGS_BRANCHES_ROUTES.ROOT`).
- Backend read-only API owners:
  - `GET /api/v1/admin/settings/branches` (`admin-settings-branches-query.controller.ts`)
  - `PUT /api/v1/admin/settings/branches/:branchId` (`admin-settings-branches-command.controller.ts`, requires `Idempotency-Key`)
- Authorization: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant scoped via `x-library-id`.

## Core Features
1. **Branch Directory & KPIs**: Lists all tenant branches across paginated API fetches (up to 20 pages, `limit=100`) with Total, Active, and Inactive summary badges.
2. **Search, Sort & Pagination (URL-backed)**: Case-insensitive search across name, code, manager, address, phone, and timing; sortable columns (`name`, `manager`, `status`); shared `AdminTablePagination` with URL query synchronization (`q`, `sort`, `dir`, `page`, `pageSize`).
3. **Responsive Views**: Desktop table (`AdminSettingsBranchesTable`) and mobile card list (`AdminSettingsBranchesMobileList`) with identical Edit and Activate/Deactivate actions and 44px touch targets.
4. **Edit Branch Modal (`AdminSettingsBranchesEditModal`)**: React Hook Form + Zod validation with read-only centrally managed `name` and `code`, editable `manager`, `phone`, `email`, `timing`, `totalCapacity`, `address`, and `status`, plus `beforeunload` dirty-state guard.
5. **Status Toggle & Idempotent Mutations**: Single-click Activate/Deactivate and Edit Save reuse per-intent `Idempotency-Key` headers, guard against double submission (`isUpdating`), and invalidate scoped list caches.
6. **Resilience & Scope Safety**: Wrapped in `AdminErrorBoundary`, structural `loading.tsx` skeleton, localized `error.tsx`/`not-found.tsx`, scope-keyed TanStack Query cache (`role`, `libraryId`, `branchId`, `userId`) with `prevScopeRef`-gated `placeholderData`, and sanitized localized error messages via `resolveAdminSettingsBranchesErrorMessage`.

## Known Deferred Items
- Runtime browser checks, multi-viewport visual/zoom checks, and Web Vitals verification are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Pre-existing English placeholder strings in `AdminSettingsBranchesEditModal` (targeted by existing tests) and Zod inline validation strings remain intact.
- `AdminSettingsBranchesMobileList` retains existing `aria-label="Branches mobile list"`.

## Unit 26 Audit & Repair (2026-12-20)
- Switched HTTP status constants in `constants/admin_settings_branches.constants.ts` to `http-status-codes` `StatusCodes` and replaced hardcoded `500` in `api/admin_settings_branches.api.ts`.
- Replaced `sm:min-w-[240px]` → `sm:min-w-60` in `components/AdminSettingsBranchesPanel.tsx`.
- Upgraded `saveKeyRef` and `toggleKeyRef` in `hooks/useAdminSettingsBranchesData.ts` to `JSON.stringify` fingerprinted `{ sig, key }` refs and preserved `errorCode`/`statusCode`/`requestId` via `toApiError()`.
- Open `⚠️` notes: raw `sonner` import (`src/lib/toast.ts` missing), Devanagari in `locales/admin_settings_branches_hi.json`, short feature doc (pending full 22-section expansion), and live runtime/CI blockers.
