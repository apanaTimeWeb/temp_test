# Admin Settings — Branches (`settings_branches`) Forbidden Rules

1. **No Raw Backend Error Leaks**: Never render `error.message` directly in UI banners or toasts. Route all errors through `resolveAdminSettingsBranchesErrorMessage`.
2. **No Cross-Module Route Coupling**: Never import `ADMIN_ROUTES` from `navigation_shell` into `settings_branches`. Use `ADMIN_SETTINGS_BRANCHES_ROUTES.ROOT`.
3. **No Missing Scope Dimensions**: Never omit `role`, `libraryId`, `branchId`, or `userId` from TanStack Query keys or allow stale `placeholderData` to leak across scope changes.
4. **No Non-Idempotent Mutations**: Never send `PUT /api/v1/admin/settings/branches/:branchId` without a per-intent `Idempotency-Key` or without an `isUpdating` double-submit guard.
5. **No Raw Hex or Undefined Tailwind v3 Tokens**: Never use raw hex colors, `text-primary`, `focus:ring-primary`, `focus-visible:ring-primary`, `focus-visible:ring-focus-ring`, `text-body`, or `text-section-title`.
6. **No Feature Removal or Test Weakening**: Do not hide/remove Edit, Toggle, Sort, Search, Pagination, or mobile parity, and do not modify existing test assertions to bypass failures.
7. **No Backend Edits**: `backend/` is strictly read-only.
8. **No `dangerouslySetInnerHTML`, `document.write`, `any`, or `console.*` in production code**.
9. **File Size Limits**: Keep `.tsx <= 300`, hooks `<= 150`, utils `<= 120`, schemas/types/api `<= 200` lines.
