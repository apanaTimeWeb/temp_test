# admin_communication_notification_center — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema`, approved `frontend_admin` UI primitives (`AdminErrorBoundary`, `Dialog`), and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules.
- Do not invent or call unbacked API endpoints, DTO fields, role names, or query parameters outside the owning NestJS controllers (`admin-communication-notification-center-{query,command}.controller.ts`).
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminCommunicationNotificationCenterErrorMessage`.
- Do not allow `placeholderData` or query cache keys to leak across `role` / `libraryId` / `branchId` / `userId` scope changes.
- Do not allow `notification.link` to navigate outside `/admin/` internal routes.
- Do not hardcode visible UI text; use `ADMIN_COMMUNICATION` keys synced across submodule EN/HI JSONs and `admin_merged_{en,hi}.json`.
- Do not use invalid Tailwind v4 `@theme` aliases (`border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `text-body`, `text-section-title`) or raw hex colors.
- Do not remove `role="status"` / `aria-label` / `sr-only` text on `loading.tsx`, `min-h-11` touch targets, `motion-safe:` guards, `isPending` double-submit guards, or the dismiss confirmation dialog.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
