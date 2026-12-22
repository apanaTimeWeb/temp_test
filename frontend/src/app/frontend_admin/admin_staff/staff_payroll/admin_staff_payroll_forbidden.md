# admin_staff_payroll — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema` / `@/lib/display_value` / `@/lib/errorMonitoring`, approved UI primitives (`AdminErrorBoundary`, `AdminTablePagination`, `Dialog*`), `AdminBranchProvider`, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules or `ADMIN_ROUTES` from `navigation_shell` inside `url_config.ts` / `not-found.tsx`.
- Do not invent endpoints outside `admin-staff-payroll-{query,command}.controller.ts`.
- Do not show optimistic success for financial disbursement actions or omit `Idempotency-Key` / `isDisbursing` double-submit guards.
- Do not omit `role`, `libraryId`, `branchId`, or `userId` from query keys or re-enable unconditional `keepPreviousData`.
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminStaffPayrollErrorMessage`.
- Do not export unescaped CSV/Excel cells without formula-injection neutralization (`escapePayrollCsvCell` / `escapePayrollExcelCell`).
- Do not expose full unmasked bank account numbers or bypass `noopener,noreferrer` / `opener = null` on WhatsApp share popups.
- Do not use invalid Tailwind v4 `@theme` aliases (`text-micro`, `text-primary`, `focus-visible:ring-primary`, `focus:ring-primary`).
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
