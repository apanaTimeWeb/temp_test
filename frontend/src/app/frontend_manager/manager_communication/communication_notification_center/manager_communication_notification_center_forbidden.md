# manager_communication_notification_center — Forbidden Rules

## Module Boundary

- Keep all notification-center code inside `src/app/frontend_manager/manager_communication/communication_notification_center/`.
- Never import sibling communication modules or parent shared business buckets.
- Never add barrel files (`index.ts`, `export * from`) or relative parent imports (`../`).
- Keep `config/manager_communication_notification_center.url_config.ts` strictly limited to `_ROUTES` and `_API`.

## API, Security & Data Traps

- Never use raw `fetch`/`axios` outside tests/MSW handlers; use `@/lib/api` `apiFetch<T>`.
- Never leak raw `err.message`/`res.message` to UI; map via `resolveNotificationCenterErrorKey`.
- Never display unmasked member phones in dropdowns/UI/exports.
- Never synthesize fake helpline numbers, fake ref numbers, fake message bodies, or fake `"Take Action"` success toasts.
- Never use `keepPreviousData` or call `toast.*` inside `queryFn`.
- Never export unneutralized CSV cells.

## UI, Styling & Verification Prohibitions

- Never use Tailwind v4 CSS syntax (`theme(--...)`, `@theme inline`, `color-mix()`).
- Never use `z-50` or `bg-overlay-backdrop` for modals; use `z-30 bg-overlay shadow-dialog`.
- Never claim live backend/browser runtime verification passed when waived (`DEFERRED_TO_HOST_RUNTIME`).
