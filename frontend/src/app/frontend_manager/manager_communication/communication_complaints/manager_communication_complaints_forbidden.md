# manager_communication_complaints — Forbidden Rules

## Module Boundary

- Keep all complaints-owned code inside `src/app/frontend_manager/manager_communication/communication_complaints/`.
- Never import sibling modules (notices, WhatsApp logs, templates, members, etc.) or parent shared business buckets.
- Never add barrel files (`index.ts`/`index.tsx`, `export * from`) or relative parent imports (`../`).
- Keep `config/manager_communication_complaints.url_config.ts` strictly limited to `MANAGER_COMMUNICATION_COMPLAINTS_ROUTES` and `MANAGER_COMMUNICATION_COMPLAINTS_API`.

## API, Security & Data Traps

- Never use raw `fetch`/`axios` outside tests/MSW handlers; always use `@/lib/api` `apiFetch<T>`.
- Never expose raw backend error messages or stack traces to UI users; map via `resolveComplaintsErrorKey`.
- Never synthesize fake `createdAt` timestamps or hardcoded fallback phone numbers (`9876543210`).
- Never show optimistic success, close the resolve modal, or open WhatsApp before server confirmation succeeds.
- Never render unescaped user data in Excel HTML exports or unneutralized formula prefixes in CSV/Excel exports.
- Never store complaints or PII in `localStorage`/`sessionStorage`.
- Never display unmasked member phone numbers in table/modal/export views.

## UI, Styling & Verification Prohibitions

- Never use Tailwind v4 CSS syntax (`theme(--...)`, `@theme inline`, `color-mix()`) — repository uses Tailwind `^3.4.14`.
- Never use raw hex/rgb/rgba colors or opacity token hacks; consume semantic design tokens only.
- Never use `z-50` or `bg-overlay-backdrop` for modals; use `z-30 bg-overlay shadow-dialog`.
- Never claim live backend/browser E2E verification passed when it was waived (`DEFERRED_TO_HOST_RUNTIME`).
