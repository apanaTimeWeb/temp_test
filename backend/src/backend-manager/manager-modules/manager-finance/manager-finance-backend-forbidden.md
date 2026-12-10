# Manager manager-finance Domain Forbidden Invariants

## What is NEVER allowed in this domain

1. **Never put controllers, services, repositories, DTOs or entities directly in `manager-finance/`.**
   Consequence: breaks Domain Quarantine, so the AI repair unit is no longer the sub-module.
   Rule: 0A.2 item 2, Critical Structure Gate.

2. **Never create `manager-finance/common/` or `manager-finance/shared/`.**
   Consequence: hidden coupling across finance-auto-suspend, finance-collect-fee, finance-fines-payments, finance-payment-promises, finance-renewals, finance-security-deposits, finance-subscriptions, finance-trust-scores; WET isolation lost.
   Rule: 0A.2 item 3.

3. **Never import one sub-module's service/repository/DTO from another (finance-auto-suspend ↔ finance-collect-fee ↔ finance-fines-payments ↔ finance-payment-promises ↔ finance-renewals ↔ finance-security-deposits ↔ finance-subscriptions ↔ finance-trust-scores).**
   Consequence: the ZIP Guarantee and sibling isolation firewall (Gate 3) fail.
   Rule: 0A.2 item 4, 0B.

4. **Never merge two bounded contexts into one sub-module or create an "X-and-Y" domain.**
   Consequence: different entity lifecycles share one repair unit and blur ownership.
   Rule: 0A.2 item 13.

5. **Never let two sub-modules own the same table or DDL migration.**
   Consequence: conflicting migrations and unclear write ownership.
   Rule: 39A, 39B.

6. **Never register an event-registry file under `manager-finance/`.**
   Consequence: secondary registries diverge from `src/core/event-registry.constants.ts`.
   Rule: 50 (Single Event Registry).
