# Manager finance-renewals Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (finance-auto-suspend, finance-collect-fee, finance-fines-payments, finance-payment-promises, finance-security-deposits, finance-subscriptions, finance-trust-scores) from finance-renewals.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: finance-renewals can no longer be compiled/repaired in isolation and a change in a sibling silently alters finance-renewals behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `manager-finance/common/`, `manager-finance/shared/` or loose business files at the manager-finance root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call ManagerFinanceRenewalsRepository (tables admin_members, admin_membership_plans, admin_shifts, admin_seats, manager_member_subscriptions, admin_payments, admin_notifications) from controllers such as ManagerFinanceRenewalsCommandController; only services of finance-renewals may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside finance-renewals's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never drop the Idempotency-Key handling on POST /api/v1/manager/finance/renewals/:id/renew.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

7. **Never emit event names as inline strings; use the constants (`manager.finance.renewals.renewed`, `manager.finance.renewals.reminder_sent`) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7
