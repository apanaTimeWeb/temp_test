# admin_communication_whatsapp_templates — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema` / `@/lib/errorMonitoring`, approved `frontend_admin` UI primitives (`AdminErrorBoundary`, `Dialog`), `AdminBranchProvider`, `ADMIN_BRAND_CONFIG`, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules.
- Do not invent or call unbacked API endpoints, DTO fields, role names, or query parameters outside `admin-communication-whatsapp-templates-{query,command}.controller.ts`.
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminCommunicationWhatsappTemplatesErrorMessage`.
- Do not allow `placeholderData` or query cache keys to leak across `role` / `libraryId` / `branchId` / `userId` scope changes.
- Do not open `wa.me` test dispatch without `noopener,noreferrer` and digit-only phone sanitization.
- Do not bypass `ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.ROOT` in `not-found.tsx`.
- Do not use invalid Tailwind v4 `@theme` aliases (`border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `text-body`, `text-section-title`) or raw hex colors.
- Do not remove `isSaving` double-submit guards, per-intent `Idempotency-Key` retention, `min-h-11` touch targets, `motion-safe:` guards, or the delete confirmation dialog.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
