# Admin Navigation — Shell (`navigation_shell`) Features

## Route & API Ownership
- Owns the canonical role route registry (`constants/AdminApplicationRoutes.ts`), branch context (`AdminBranchProvider`), TanStack Query provider (`AdminQueryProvider`), responsive header (`AdminShellHeader`), notifications/profile menus, theme toggle, and logout modal.
- Shell API endpoints (`config/admin_navigation_shell.url_config.ts`, paired with `backend/src/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.ts`):
  - `GET /api/v1/admin/navigation/branches`
  - `GET /api/v1/admin/navigation/entitlements`
  - `GET /api/v1/admin/navigation/notifications`
  - `PATCH /api/v1/admin/navigation/notifications/mark-all-read` (`Idempotency-Key`, naturally idempotent per Rule 103)
  - `PATCH /api/v1/admin/navigation/notifications/:id/read` (`Idempotency-Key`, naturally idempotent per Rule 103)
- Owned locale namespace: `ADMIN_SHELL` (`admin_shell_{en,hi}.json`, `111/111` keys synced into `admin_merged_{en,hi}.json`).

## Core Features
1. **AdminShellRoute**: Wraps `/admin` routes in `ThemeProvider`, `AdminQueryProvider`, `AdminBranchProvider`, `AdminShellEntitlementFrame`, synchronized sidebar + header, and `Toaster`.
2. **Branch Context (`AdminBranchProvider`)**: Loads tenant branches via `fetchAdminNavigationBranches`, syncs URL/storage/cookie, and clears branch-scoped `queryClient` queries on branch switch.
3. **Header Notifications & Profile Menus**: Live unread notifications with mark-read / mark-all-read rollback + per-intent `Idempotency-Key`, profile dropdown with link to `settings_profile`, and `Escape` / outside-click dismissal.
4. **Logout Modal (`AdminShellLogoutModal`)**: Portal dialog with `isConnected`-guarded focus restoration, best-effort server session revocation, `clearAuthState('admin')`, `removeBrowserStorageItem`, and `queryClient?.clear()`.
5. **Theme Toggle (`AdminShellThemeToggle`)**: Hydration-safe dark/light toggle via `next-themes`.

## Unit 25 Audit Updates (2026-12-26)
- Replaced raw `window.localStorage.removeItem('admin_selected_branch')` in `AdminShellHeader.tsx` with `removeBrowserStorageItem()` (`299/300L`).
- Removed raw `err.message` exposure in `AdminBranchProvider.tsx` catch block.
- Converted physical RTL `text-left` → `text-start` in `AdminShellLogoutModal.tsx` and `AdminShellNotificationsMenu.tsx`.
- Standardized focus rings to verified Tailwind v3.4 `focus-visible:ring-focus-ring` across shell controls.
- Synced docs to all `5` paired BE routes (incl. `GET /entitlements`) and `111/111` EN/HI keys.

## Known Deferred Items
- Runtime browser checks, multi-viewport visual/zoom checks, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
