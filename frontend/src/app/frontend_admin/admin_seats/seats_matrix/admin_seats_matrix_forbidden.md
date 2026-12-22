# admin_seats_matrix — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own local files, approved zero-business host infrastructure, and documented host contracts.
- Sibling submodules (including `seats_management`, `shifts_*`, and `lockers_*`) must not be imported or runtime-coupled.

## Prohibitions
- Do not export anything other than `ADMIN_SEATS_MATRIX_ROUTES` and `ADMIN_SEATS_MATRIX_API` from `config/admin_seats_matrix.url_config.ts`.
- Do not reintroduce unstyled legacy presentation hooks (`ss-*`) or nonexistent Tailwind v3 classes (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Do not bypass `resolveAdminSeatsMatrixErrorMessage()` or render raw `err.message`, SQL/Prisma errors, or stack traces in UI or toasts.
- Do not emit premature success toasts before backend mutation responses succeed.
- Do not bypass `escapeSeatMatrixExcelCell()` or `escapeSeatMatrixHtml()` in spreadsheet/print exports.
- Do not replace scope-gated `placeholderData` with unconditional `keepPreviousData`.
- Do not store server response data in Zustand or web storage.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
- Do not remove keyboard, focus, reduced-motion, or semantic accessibility behavior.
