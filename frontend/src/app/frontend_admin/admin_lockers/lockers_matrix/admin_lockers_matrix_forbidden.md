# admin_lockers_matrix — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own local files, approved zero-business host infrastructure, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not export anything other than `ADMIN_LOCKERS_MATRIX_ROUTES` and `ADMIN_LOCKERS_MATRIX_API` from `config/admin_lockers_matrix.url_config.ts`.
- Do not reintroduce nonexistent Tailwind v3 classes (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Do not bypass `resolveAdminLockersMatrixErrorMessage()` or expose raw `err.message`, SQL/Prisma errors, or stack traces.
- Do not bypass `escapeLockerExcelCell()` or `escapeLockerHtml()` in spreadsheet/print exports.
- Do not replace scope-gated `placeholderData` with unconditional `keepPreviousData`.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
