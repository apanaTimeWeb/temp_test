# admin_staff_attendance — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema` / `@/lib/display_value` / `@/lib/errorMonitoring`, approved UI primitives (`AdminErrorBoundary`, `AdminTablePagination`, `Dialog*`), `useAdminApplicationInfrastructureUrlQueryState`, `AdminBranchProvider`, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules or `ADMIN_ROUTES` from `navigation_shell` inside `url_config.ts` / `not-found.tsx`.
- Do not invent endpoints outside `admin-staff-attendance-{query,command}.controller.ts`.
- Do not omit `role`, `libraryId`, `branchId`, or `userId` from query keys or re-enable unconditional `keepPreviousData`.
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminStaffAttendanceErrorMessage`.
- Do not export unescaped CSV/Excel cells without formula-injection neutralization (`escapeAttendanceCsvCell` / `escapeAttendanceExcelCell`).
- Do not bypass `noopener,noreferrer` / `opener = null` on print windows.
- Do not use invalid Tailwind v4 `@theme` aliases (`focus-visible:ring-primary`, `focus:ring-primary`, `text-primary`, `text-micro`).
- Do not remove `isPending` double-submit guards or per-intent `Idempotency-Key` retention.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
