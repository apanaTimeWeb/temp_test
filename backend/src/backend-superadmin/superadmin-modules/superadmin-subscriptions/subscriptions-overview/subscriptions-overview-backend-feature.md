---
feature: "superadmin_subscriptions-overview"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "subscriptions-overview-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# subscriptions-overview backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api.ts

Relevant client functions: fetchSuperadminSubscriptionsOverview, createSuperadminSubscriptionOverview, updateSuperadminSubscriptionOverview.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `overview-constants/superadmin-subscriptions-overview-constants.ts`
- `overview-constants/superadmin-subscriptions-overview-events.constants.ts`
- `overview-controllers/superadmin-subscriptions-overview-command.controller.ts`
- `overview-controllers/superadmin-subscriptions-overview-query.controller.ts`
- `overview-domain/superadmin-subscriptions-overview-read-model.domain.ts`
- `overview-domain/superadmin-subscriptions-overview-subscription.domain.ts`
- `overview-dto/superadmin-subscriptions-overview-command-response.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-filter.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-history-request.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.ts`
- `overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.ts`
- `overview-exceptions/superadmin-subscriptions-overview-exceptions.ts`
- `overview-locales/en/superadmin-subscriptions-overview-errors.json`
- `overview-locales/en/superadmin-subscriptions-overview-messages.json`
- `overview-locales/hi/superadmin-subscriptions-overview-errors.json`
- `overview-locales/hi/superadmin-subscriptions-overview-messages.json`
- `overview-mappers/superadmin-subscriptions-overview-rag.mapper.ts`
- `overview-mappers/superadmin-subscriptions-overview-response.mapper.ts`
- `overview-mappers/superadmin-subscriptions-overview-subscription.mapper.ts`
- `overview-migrations/.gitkeep`
- `overview-repositories/superadmin-subscriptions-overview-read.repository.ts`
- `overview-repositories/superadmin-subscriptions-overview-search.repository.ts`
- `overview-repositories/superadmin-subscriptions-overview-subscription.entity.ts`
- `overview-repositories/superadmin-subscriptions-overview-write.repository.ts`
- `overview-services/superadmin-subscriptions-overview-authorization.service.ts`
- `overview-services/superadmin-subscriptions-overview-orchestrator.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-action.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-create.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-history.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-list-query.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.ts`
- `overview-services/superadmin-subscriptions-overview-subscription-update.service.ts`
- `overview-tests/fixtures/mock-scenarios.ts`
- `overview-tests/harness/subscriptions-overview.harness.ts`
- `overview-tests/harness/subscriptions-overview.seed.ts`
- `overview-tests/integration/superadmin-subscriptions-overview-authorization.integration.spec.ts`
- `overview-tests/integration/superadmin-subscriptions-overview-frontend-contract.integration.spec.ts`
- `overview-tests/integration/superadmin-subscriptions-overview-idempotency.integration.spec.ts`
- `overview-tests/integration/superadmin-subscriptions-overview-scope-isolation.integration.spec.ts`
- `overview-tests/unit/superadmin-subscriptions-overview-authorization.service.spec.ts`
- `overview-tests/unit/superadmin-subscriptions-overview-command-workflows.spec.ts`
- `overview-tests/unit/superadmin-subscriptions-overview-query-workflows.spec.ts`
- `overview-tests/unit/superadmin-subscriptions-overview-response.mapper.spec.ts`
- `overview-types/superadmin-subscriptions-overview-types.ts`
- `required-core-contracts.json`
- `subscriptions-overview-backend-contract.md`
- `subscriptions-overview-backend-feature.md`
- `subscriptions-overview-backend-forbidden.md`
- `subscriptions-overview.module.ts`
- `superadmin-subscriptions-overview-collection.json`
- `superadmin-subscriptions-overview-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api.ts

Relevant client functions: fetchSuperadminSubscriptionsOverview, createSuperadminSubscriptionOverview, updateSuperadminSubscriptionOverview.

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


## Subscription owner draft/read runtime — source checkpoint

Source `3420c72f5aaa404307d32bb68873b79ba3278eac`. Registered MASTER_DB subscription schema and plan owner dependencies inspected. Five owner-local production files implement internal list/detail, immutable domain validation, explicit transaction checks, DRAFT create and revision-CAS replacement, and request-scoped runtime factory. Read scope is library UUID, fixed parameterized SQL, REPEATABLE READ count/page, joined plan/library names; no arbitrary tenant data query. Mutations lock the active plan revision and selected cycle price before library and draft, preserve exact bigint minor units, reject stale revision/non-DRAFT/previously configured lifecycle fields, and never accept client price or activate/renew/cancel a subscription. Existing schema permits multiple drafts. Four distinct provisioned **platform-wide** permissions required; no per-library delegated authorization asserted. Shared Redis lease, authorized durable receipt, safe audit and library-scoped immutable events/outbox append in one transaction. Registered new v1 subscription draft events require matching library UUID in immutable log and both payloads; dispatch retains scope. Existing Plans/Notices global v1 payloads unchanged. No public route or canonical response freeze, no host registration, permission seeds, payment, promotion consumption, renewal, lifecycle, invoice or entitlement side effect. 121/121 isolated tests (110 prior +11 new), 11 tested source/test blobs match, strict changed closure compile using temporary TypeORM shape. No live PostgreSQL/Redis/JWT or whole framework build, full checkout or cumulative archive. This direct Plans/Billing dependency does not close prior Notice or Phase12/13 gates. Evidence: `backend/database-architecture/entity-phase1/phase13/subscriptions-draft-runtime-verification.json`.
