# Admin communication-whatsapp-templates Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`communication-complaints`, `communication-notices`, `communication-notification-center`, `communication-whatsapp-logs`) from `communication-whatsapp-templates`.**
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-communication/common/`, `admin-communication/shared/` or loose business files at the `admin-communication` root.**
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call `AdminCommunicationWhatsappTemplatesRepository` (table `public.admin_whatsapp_templates`) directly from controllers; only `AdminCommunicationWhatsappTemplatesService` may call it.**
   Rule: 7, 8, 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Rule: 7, 89, 29

5. **Never trust `actorId`, `actorRole` or `libraryId` from the request body/query for authorization; always use verified JWT context (`@AdminTenantId()`, `@AdminTenantScope()`).**
   Rule: 0G, 83

6. **Never emit event names as inline or lowercase strings; use `ADMIN_WA_TEMPLATES_EVENTS` (`COMMUNICATION.WHATSAPP_TEMPLATE.CREATED`, `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`, `COMMUNICATION.WHATSAPP_TEMPLATE.DELETED`).**
   Rule: 50, 0A.2 item 7

7. **Never return ORM entities (`AdminCommunicationWhatsappTemplatesTemplateEntity`) from services or controllers; always map to `AdminCommunicationWhatsappTemplateDomain` or RAG projection.**
   Rule: 89

8. **Never omit `::public.admin_whatsapp_templates_dispatch_mode_enum` cast on SQL writes/filters or `ESCAPE '\\'` on `ILIKE` search patterns.**
   Rule: live PostgreSQL parity & SQL safety

9. **Never mutate `public.admin_whatsapp_templates` without a transaction, `FOR UPDATE` lock (on update/delete), `public.audit_logs`, and `public.outbox_events`.**
   Rule: 49, 50, 101
