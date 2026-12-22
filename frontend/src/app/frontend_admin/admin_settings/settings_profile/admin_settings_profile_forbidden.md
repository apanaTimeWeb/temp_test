# Admin Settings — Profile (`settings_profile`) Forbidden Rules

1. **No Raw Backend Error Leaks**: Never render `err.message` / `error.message` directly in UI alerts or toasts. Route all errors through `resolveAdminSettingsProfileErrorMessage`.
2. **No Cross-Module `ADMIN_ROUTES` Imports**: Use `ADMIN_SETTINGS_PROFILE_ROUTES` for canonical module routes and cross-links.
3. **No Unscoped Query Keys or Cross-Scope Data Leaks**: Always include `role`, `libraryId`, `branchId`, and `userId` in query keys for `detail`, `sessions`, `history`, and `subscription`; gate `placeholderData` via `prevScopeRef`.
4. **No Non-Idempotent Mutations or Double Submits**: Send per-intent `Idempotency-Key` and guard with `isPending` on profile save, password change, and session revoke.
5. **No Unescaped CSV Export**: Always sanitize CSV cells with `escapeAdminProfileCsvCell` to block formula injection.
6. **No Raw Hex or Undefined Tailwind v3 Tokens**: Never use raw hex colors, `text-primary`, `text-micro`, `text-body`, `text-section-title`, `focus:ring-focus-ring`, or `focus-visible:ring-primary`.
7. **No Feature Removal, Test Weakening, or Backend Edits**: Preserve all 6 navigation tabs, unsaved-changes guard, existing tests, and keep `backend/` read-only.
8. **File Size Limits**: `.tsx <= 300`, hooks `<= 150`, utils `<= 120`, schemas/types/api `<= 200`.
