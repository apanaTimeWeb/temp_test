# Admin finance-auto-suspend Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (finance-payments, finance-referrals, finance-refunds, finance-security-deposits) from finance-auto-suspend.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: finance-auto-suspend can no longer be compiled/repaired in isolation and a change in a sibling silently alters finance-auto-suspend behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-finance/common/`, `admin-finance/shared/` or loose business files at the admin-finance root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call AdminFinanceAutoSuspendRepository (tables admin_auto_suspend_rules, admin_members) from controllers such as AdminFinanceAutoSuspendCommandController; only services of finance-auto-suspend may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside finance-auto-suspend's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never drop the Idempotency-Key handling on PUT /api/v1/admin/finance/auto-suspend/rules.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

7. **Never return ORM entities (`AdminFinanceAutoSuspendRuleEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89
