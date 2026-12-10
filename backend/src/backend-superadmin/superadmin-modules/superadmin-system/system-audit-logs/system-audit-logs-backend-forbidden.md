# Superadmin system-audit-logs Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (system-health-overview) from system-audit-logs.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: system-audit-logs can no longer be compiled/repaired in isolation and a change in a sibling silently alters system-audit-logs behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-system/common/`, `superadmin-system/shared/` or loose business files at the superadmin-system root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call superadmin-system-audit-logs-read.repository.ts from controllers such as superadmin-system-audit-logs-query.controller.ts; only services of system-audit-logs may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside system-audit-logs's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83
