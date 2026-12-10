# Admin communication-whatsapp-templates Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (communication-complaints, communication-notices, communication-notification-center, communication-whatsapp-logs) from communication-whatsapp-templates.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: communication-whatsapp-templates can no longer be compiled/repaired in isolation and a change in a sibling silently alters communication-whatsapp-templates behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-communication/common/`, `admin-communication/shared/` or loose business files at the admin-communication root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call AdminCommunicationWhatsappTemplatesRepository (tables admin_whatsapp_templates) from controllers such as AdminCommunicationWhatsappTemplatesCommandController; only services of communication-whatsapp-templates may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside communication-whatsapp-templates's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never emit event names as inline strings; use the constants (`admin.communication.whatsapp_template.created`, `admin.communication.whatsapp_template.updated`, `admin.communication.whatsapp_template.deleted`) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7

7. **Never return ORM entities (`AdminCommunicationWhatsappTemplatesTemplateEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89
