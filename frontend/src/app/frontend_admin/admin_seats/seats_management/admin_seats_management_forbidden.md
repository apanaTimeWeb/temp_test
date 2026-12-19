# admin_seats_management — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own local files, approved zero-business host infrastructure, and documented host contracts.
- Sibling submodules (including `seats_matrix`, `shifts_*`, and `lockers_*`) must not be imported or runtime-coupled.

## Prohibitions
- Do not export anything other than `ADMIN_SEATS_MANAGEMENT_ROUTES` and `ADMIN_SEATS_MANAGEMENT_API` from `config/admin_seats_management.url_config.ts`.
- Do not use nonexistent Tailwind v3 classes (`text-primary`, `focus-visible:ring-primary`, `text-section-title`, `text-body`).
- Do not bypass `resolveAdminSeatsManagementErrorMessage()` or expose raw `err.message`, SQL/Prisma errors, or stack traces.
- Do not bypass `escapeSeatExcelCell()` or `escapeSeatHtml()` in Excel/print exports.
- Do not replace scope-gated `placeholderData` with unconditional `keepPreviousData`.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
- Do not store server response data in Zustand or web storage.
- Do not remove keyboard, focus, reduced-motion, or semantic accessibility behavior.
