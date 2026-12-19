# admin_staff_directory — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema` / `@/lib/display_value` / `@/lib/errorMonitoring`, approved UI primitives (`AdminErrorBoundary`, `AdminTablePagination`, `Dialog*`, `SearchableCombobox`), `useAdminApplicationInfrastructureUrlQueryState`, `AdminBranchProvider`, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules.
- Do not remove `STAFF_DIRECTORY_NOTICE` from `page.tsx` or `ADMIN_STAFF_DIRECTORY_CANONICAL_ROUTE` used by parent `admin_staff/page.tsx`.
- Do not invent endpoints outside `admin-staff-directory-{query,command}.controller.ts`.
- Do not omit `role`, `libraryId`, `branchId`, or `userId` from query keys or re-enable unconditional `keepPreviousData`.
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminStaffDirectoryErrorMessage`.
- Do not export unescaped CSV/Excel cells without formula-injection neutralization (`escapeStaffCsvCell` / `escapeStaffExcelCell`).
- Do not expose unmasked staff email/phone in collection tables or bypass `noopener,noreferrer` / `opener = null` on print windows.
- Do not use invalid Tailwind v4 `@theme` aliases (`focus-visible:ring-primary`, `focus:ring-primary`, `text-primary`, `text-micro`, `text-body`, `text-section-title`).
- Do not remove `isPending` double-submit guards, per-intent `Idempotency-Key` retention, or `useAdminStaffDirectoryUnsavedChangesGuard`.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
