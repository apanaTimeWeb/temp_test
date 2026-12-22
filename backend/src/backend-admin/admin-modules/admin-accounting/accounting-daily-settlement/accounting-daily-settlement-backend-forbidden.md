# Admin accounting-daily-settlement Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`accounting-expenses`, `accounting-financial-reports`, `accounting-seat-gap-report`).**
   Consequence: Breaks standalone AI repairability and introduces hidden cross-submodule coupling.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `admin-accounting/common/`, `admin-accounting/shared/`, or loose business files at the `admin-accounting` root.**
   Consequence: Re-introduces shared business coupling and violates domain quarantine.
   Rule: 0A.2 item 3, Critical Structure Gate.

3. **Never trust client-supplied `libraryId`, `branchId`, or `approvedBy` as authority for tenant isolation or audit identity.**
   Consequence: Enables cross-tenant data leakage or audit-trail spoofing (P0 security vulnerability). Always use verified JWT `TenantContext` (`actorId`, `libraryId`, `branchId`) and verify branch ownership in SQL.
   Rule: 0G, 30, 39, 83.

4. **Never leave subqueries inside `RETURNING` with unqualified tenant columns (e.g., `b.library_id = library_id`).**
   Consequence: PostgreSQL resolves unqualified `library_id` to inner alias `b.library_id`, turning the predicate into a tautology and leaking another tenant's branch name. Always qualify as `public.admin_daily_settlements.library_id`.
   Rule: 0G, 39.

5. **Never skip `FOR UPDATE`, `audit_logs`, or `outbox_events` on settlement verification/creation mutations, or omit `IdempotencyInterceptor` on command routes.**
   Consequence: Concurrent approvals race, retries duplicate settlements, and accounting changes lose immutable audit/event history.
   Rule: 8A.1, 30, 41, 103, 118.

6. **Never return raw ORM entities, raw SQL/stack traces, unescaped `ILIKE` patterns, or `javascript:` URLs in `bankDepositSlipUrl`.**
   Consequence: Persistence leakage, secret/SQL exposure, wildcard DoS, or stored XSS.
   Rule: 6, 28, 35, 46, 89, 92.

7. **Never use raw numeric HTTP status codes or exceed Rule 75 file-size ceilings.**
   Consequence: Silent auth/authz status bugs and bloated files that degrade AI repair accuracy.
   Rule: 9, 75.
