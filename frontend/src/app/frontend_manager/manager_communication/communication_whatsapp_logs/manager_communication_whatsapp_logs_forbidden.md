# manager_communication_whatsapp_logs — Forbidden Rules

## Module Boundary

- Keep all WhatsApp logs code inside `src/app/frontend_manager/manager_communication/communication_whatsapp_logs/`.
- Never import sibling communication modules or parent shared business buckets.
- Never add barrel files (`index.ts`, `export * from`) or relative parent imports (`../`).
- Keep `config/manager_communication_whatsapp_logs.url_config.ts` strictly limited to `_ROUTES` and `_API`.

## API, Security & Data Traps

- Never use raw `fetch`/`axios` outside tests/MSW handlers; use `@/lib/api` `apiFetch<T>`.
- Never expose unmasked phone numbers in UI tables, detail dialogs, or CSV exports.
- Never export unneutralized CSV cells.
- Never leak raw `err.message`/`res.message` to UI; map via `resolveWhatsappLogsErrorKey`.
- Never use `keepPreviousData` or call `toast.*` inside `queryFn`.

## UI, Styling & Verification Prohibitions

- Never use Tailwind v4 CSS syntax (`theme(--...)`, `@theme inline`, `color-mix()`).
- Never use `z-50` or `bg-overlay-backdrop` for dialogs; use `z-30 bg-overlay shadow-dialog`.
- Never claim live backend/browser runtime verification passed when waived (`DEFERRED_TO_HOST_RUNTIME`).
