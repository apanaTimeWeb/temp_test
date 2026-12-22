# manager_communication_whatsapp_templates — Forbidden Rules

## Module Boundary

- Keep all WhatsApp templates code inside `src/app/frontend_manager/manager_communication/communication_whatsapp_templates/`.
- Never import sibling communication modules or parent shared business buckets.
- Never add barrel files (`index.ts`, `export * from`) or relative parent imports (`../`).
- Keep `config/manager_communication_whatsapp_templates.url_config.ts` strictly limited to `_ROUTES` and `_API`.

## API, Security & Data Traps

- Never use raw `fetch`/`axios` outside tests/MSW handlers; use `@/lib/api` `apiFetch<T>`.
- Never expose unmasked phone numbers in toasts or hardcode sample phone `9876543210` in UI placeholders.
- Never leak raw `err.message`/`res.message` to UI; map via `resolveWhatsappTemplatesErrorKey`.
- Never use `keepPreviousData` or call `toast.*` inside `queryFn`.

## UI, Styling & Verification Prohibitions

- Never use Tailwind v4 CSS syntax (`theme(--...)`, `@theme inline`, `color-mix()`).
- Never pair identical surface and text tokens (e.g., `bg-accent text-accent`).
- Never use `z-50` or `bg-overlay-backdrop` for modals; use `z-30 bg-overlay shadow-dialog`.
- Never claim live backend/browser runtime verification passed when waived (`DEFERRED_TO_HOST_RUNTIME`).
