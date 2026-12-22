# admin_communication_whatsapp_logs — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import its own local files, canonical `@/lib/api` / `@/lib/apiSchema` / `@/lib/display_value` / `@/lib/errorMonitoring`, approved `frontend_admin` UI primitives (`AdminErrorBoundary`, `DataGrid`, `Dialog`), `useAdminApplicationInfrastructureUrlQueryState`, `AdminBranchProvider`, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not import business code from sibling submodules.
- Do not invent or call unbacked API endpoints, DTO fields, role names, or query parameters outside `admin-communication-whatsapp-logs-{query,command}.controller.ts`.
- Do not omit `role`, `libraryId`, `branchId`, or `userId` from query keys or re-enable unconditional `keepPreviousData` across scope changes.
- Do not expose raw backend/internal/stack error messages in UI; always route errors through `resolveAdminCommunicationWhatsappLogsErrorMessage`.
- Do not export unescaped CSV/Excel cells without formula-injection neutralization (`escapeWhatsappCsvCell` / `escapeWhatsappExcelCell`).
- Do not bypass `ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES.ROOT` in `not-found.tsx`.
- Do not use invalid Tailwind v4 `@theme` aliases (`border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `text-body`, `text-section-title`) or raw hex colors in app UI components.
- Do not remove `retryMutation.isPending` double-submit guards, per-intent `Idempotency-Key` retention, `min-h-11` touch targets, or `motion-safe:` guards.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
