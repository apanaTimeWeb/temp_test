# admin_shifts_gap — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own local files, approved zero-business host infrastructure, and documented host contracts.
- Sibling submodules (including `shifts_management`, `seats_*`, and `lockers_*`) must not be imported or runtime-coupled.

## Prohibitions
- Do not export anything other than `ADMIN_SHIFTS_GAP_ROUTES` and `ADMIN_SHIFTS_GAP_API` from `config/admin_shifts_gap.url_config.ts`.
- Do not reintroduce nonexistent CSS classes (`admin-dynamic-width-*`, `text-micro`, `text-primary`, `text-section-title`, `text-body`, `focus-visible:ring-primary`).
- Do not bypass `resolveAdminShiftsGapErrorMessage()` or expose raw `err.message`, SQL/Prisma errors, or stack traces.
- Do not replace scope-gated `placeholderData` with unconditional `keepPreviousData`.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
- Do not add write/mutation endpoints to this read-only analytics submodule without backend ownership approval.
