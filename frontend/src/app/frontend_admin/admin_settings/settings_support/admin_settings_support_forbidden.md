# Admin Settings — Support (`settings_support`) Forbidden Rules

1. **No Raw Backend Error Leaks**: Never render `err.message` / `error.message` / `detailError.message` directly. Route all errors through `resolveAdminSettingsSupportErrorMessage`.
2. **No Cross-Module `ADMIN_ROUTES` Imports**: Use `ADMIN_SETTINGS_SUPPORT_ROUTES.ROOT` in `not-found.tsx` and module code.
3. **No Unscoped Query Keys or Cross-Scope Leaks**: Include `role`, `libraryId`, `branchId`, and `userId` in `list`, `detail`, and `announcements` keys; gate `placeholderData` via `prevScopeRef`.
4. **No Non-Idempotent Ticket Creation or Double Submits**: Include UUIDv4 `Idempotency-Key` and guard with `isPending` in `submitTicket`.
5. **No Raw Hex or Undefined Tailwind v3 Tokens**: Never use raw hex colors, `text-primary`, `text-micro`, `text-body`, `text-section-title`, `focus:ring-focus-ring`, or `focus-visible:ring-primary`.
6. **File Size Limits**: `.tsx <= 300`, hooks `<= 150`, utils `<= 120`, schemas/types/api `<= 200`.
7. **No Feature Removal, Test Weakening, or Backend Edits**: Preserve both tabs, create flow, detail dialog, unsaved-changes guard, existing tests, and keep `backend/` read-only.
