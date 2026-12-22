# Admin Settings — Security (`settings_security`) Forbidden Rules

1. **No Raw Backend Error Leaks**: Never render `err.message` / `error.message` / `sessionsErrObj.message` directly. Route all errors through `resolveAdminSettingsSecurityErrorMessage`.
2. **No Cross-Module `ADMIN_ROUTES` Imports**: Use `ADMIN_SETTINGS_SECURITY_ROUTES.ROOT` in `not-found.tsx` and module code.
3. **No Unscoped Query Keys or Cross-Scope Data Leaks**: Always include `role`, `libraryId`, `branchId`, and `userId` in query keys and gate `placeholderData` via `prevScopeRef`.
4. **No Non-Idempotent Mutations or Double Submits**: Include UUIDv4 `Idempotency-Key` and guard with `isPending` on policy save, session revoke (single & bulk), and user lock/unlock.
5. **No Orphan Cache Writes**: `setQueryData` must target the exact scoped `policyQueryKey`, never an unscoped key.
6. **No Raw Hex or Undefined Tailwind v3 Tokens**: Never use raw hex colors, `border-border-input`, `text-primary`, `text-micro`, `text-body`, `text-section-title`, `text-page-title`, `focus:ring-primary`, or `focus-visible:ring-primary`.
7. **No Desktop-Only Pagination**: Keep `AdminTablePagination` accessible on both mobile and desktop layouts.
8. **No Feature Removal, Test Weakening, or Backend Edits**: Preserve all 7 tabs, existing tests, and keep `backend/` read-only.
