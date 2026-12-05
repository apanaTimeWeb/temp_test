---
feature: "superadmin_subscriptions-active-subscribers"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "subscriptions-active-subscribers-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# subscriptions-active-subscribers backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api.ts

Relevant client functions: fetchSuperadminActiveSubscribers.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts`
- `active-subscribers-controllers/superadmin-subscriptions-active-subscribers-query.controller.ts`
- `active-subscribers-domain/superadmin-subscriptions-active-subscribers-read-model.domain.ts`
- `active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts`
- `active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts`
- `active-subscribers-dto/superadmin-subscriptions-active-subscribers-filter.dto.ts`
- `active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.ts`
- `active-subscribers-locales/en/superadmin-subscriptions-active-subscribers-errors.json`
- `active-subscribers-locales/en/superadmin-subscriptions-active-subscribers-messages.json`
- `active-subscribers-locales/hi/superadmin-subscriptions-active-subscribers-errors.json`
- `active-subscribers-locales/hi/superadmin-subscriptions-active-subscribers-messages.json`
- `active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.ts`
- `active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.ts`
- `active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts`
- `active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.ts`
- `active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts`
- `active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.ts`
- `active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts`
- `active-subscribers-tests/fixtures/mock-scenarios.ts`
- `active-subscribers-tests/harness/subscriptions-active-subscribers.harness.ts`
- `active-subscribers-tests/harness/subscriptions-active-subscribers.seed.ts`
- `active-subscribers-tests/integration/superadmin-subscriptions-active-subscribers-authorization.integration.spec.ts`
- `active-subscribers-tests/integration/superadmin-subscriptions-active-subscribers-frontend-contract.integration.spec.ts`
- `active-subscribers-tests/integration/superadmin-subscriptions-active-subscribers-scope-isolation.integration.spec.ts`
- `active-subscribers-tests/unit/superadmin-subscriptions-active-subscribers-authorization.service.spec.ts`
- `active-subscribers-tests/unit/superadmin-subscriptions-active-subscribers-query-workflows.spec.ts`
- `active-subscribers-tests/unit/superadmin-subscriptions-active-subscribers-response.mapper.spec.ts`
- `active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts`
- `contracts/core-contracts.stub.ts`
- `required-core-contracts.json`
- `subscriptions-active-subscribers-backend-contract.md`
- `subscriptions-active-subscribers-backend-feature.md`
- `subscriptions-active-subscribers-backend-forbidden.md`
- `subscriptions-active-subscribers.module.ts`
- `superadmin-subscriptions-active-subscribers-collection.json`
- `superadmin-subscriptions-active-subscribers-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api.ts

Relevant client functions: fetchSuperadminActiveSubscribers.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
No server endpoint registered.

## 4. Frozen API Contract
Rule 67: NOT_VERIFIED; frontend functions are evidence, not a frozen server contract.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
NOT_VERIFIED; implementation evidence required.

## 6. Query & Mutation Flow / Key Sequences
NOT_VERIFIED; implementation evidence required.

## 7. Permissions, RBAC & Tenant Isolation Rules
NOT_VERIFIED; implementation evidence required.

## 8. Data and State Architecture
Rule 39A/39B: no authoritative table ownership or DDL approved.

## 9. Repository Layer & Query Methods
NOT_VERIFIED; implementation evidence required.

## 10. Caching Strategy & Redis Key Registry
NOT_VERIFIED; implementation evidence required.

## 11. Event Emitter & Consumer Registry
NOT_VERIFIED; implementation evidence required.

## 12. Background Jobs & Distributed Queue Tasks
NOT_VERIFIED; implementation evidence required.

## 13. Concurrency, Locks & Idempotency Rules
NOT_VERIFIED; implementation evidence required.

## 14. Error & Exception Registry
NOT_VERIFIED; implementation evidence required.

## 15. Security, PII & Audit Logging Requirements
NOT_VERIFIED; implementation evidence required.

## 16. Approved External & Infrastructure Dependencies
NOT_VERIFIED; implementation evidence required.

## 17. File Responsibility Map & Architecture Exceptions
NOT_VERIFIED; implementation evidence required.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
Domain approval and host contracts remain pending.

## 19. Rule Compliance Checklist (35+ Verification Items)
PARTIALLY_COMPLIANT for path structure only; implementation and release gates NOT_VERIFIED.

## 20. Standalone Run, Mock & Test Harness
Harness must use pg-mem, Testcontainers PostgreSQL or a mocked DataSource. Eight canonical scenarios: ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT. Harness and tests NOT_RUN.

## 21. Module Portability & Host Integration Guide
No independent bootstrap or sibling imports. Host integration and compilation NOT_VERIFIED.

## 22. Deliverables & Version History
### Sub-module self-audit & ZIP compliance gate
- [ ] All ten required self-audit gates verified (not executed).
- [ ] 14/14 release verification (not executed).

### Version changelog
| Version | Date | Change |
|---|---|---|
| 0.0.0 | 2026-12-05 | Structural reconciliation; no release or implementation claim. |
