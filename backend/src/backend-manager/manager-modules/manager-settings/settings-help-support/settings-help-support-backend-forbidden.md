# Manager settings-help-support Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (settings-branch-info, settings-security) from settings-help-support.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: settings-help-support can no longer be compiled/repaired in isolation and a change in a sibling silently alters settings-help-support behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `manager-settings/common/`, `manager-settings/shared/` or loose business files at the manager-settings root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call ManagerSettingsHelpSupportRepository (tables admin_support_tickets, admin_notices) from controllers such as ManagerSettingsHelpSupportCommandController; only services of settings-help-support may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside settings-help-support's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83
