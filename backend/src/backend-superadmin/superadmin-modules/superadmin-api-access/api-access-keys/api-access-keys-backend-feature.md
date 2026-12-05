---
feature: "superadmin_api-access-keys"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "api-access-keys-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# api-access-keys backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey.

API key issuance, list, rotation and revocation only; rate policy moved to own proposed domain.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `api-access-keys-backend-contract.md`
- `api-access-keys-backend-feature.md`
- `api-access-keys-backend-forbidden.md`
- `api-access-keys.module.ts`
- `contracts/core-contracts.stub.ts`
- `keys-constants/superadmin-api-access-keys-constants.ts`
- `keys-constants/superadmin-api-access-keys-events.constants.ts`
- `keys-controllers/superadmin-api-access-keys-command.controller.ts`
- `keys-controllers/superadmin-api-access-keys-query.controller.ts`
- `keys-domain/superadmin-api-access-keys-api-key.domain.ts`
- `keys-domain/superadmin-api-access-keys-read-model.domain.ts`
- `keys-dto/superadmin-api-access-keys-api-key-create-request.dto.ts`
- `keys-dto/superadmin-api-access-keys-api-key-list-response.dto.ts`
- `keys-dto/superadmin-api-access-keys-api-key-revoke-request.dto.ts`
- `keys-dto/superadmin-api-access-keys-api-key-rotate-request.dto.ts`
- `keys-dto/superadmin-api-access-keys-command-response.dto.ts`
- `keys-dto/superadmin-api-access-keys-filter.dto.ts`
- `keys-exceptions/superadmin-api-access-keys-exceptions.ts`
- `keys-locales/en/superadmin-api-access-keys-errors.json`
- `keys-locales/en/superadmin-api-access-keys-messages.json`
- `keys-locales/hi/superadmin-api-access-keys-errors.json`
- `keys-locales/hi/superadmin-api-access-keys-messages.json`
- `keys-mappers/superadmin-api-access-keys-api-key.mapper.ts`
- `keys-mappers/superadmin-api-access-keys-rag.mapper.ts`
- `keys-mappers/superadmin-api-access-keys-response.mapper.ts`
- `keys-migrations/.gitkeep`
- `keys-repositories/superadmin-api-access-keys-api-key.entity.ts`
- `keys-repositories/superadmin-api-access-keys-read.repository.ts`
- `keys-repositories/superadmin-api-access-keys-search.repository.ts`
- `keys-repositories/superadmin-api-access-keys-write.repository.ts`
- `keys-seeds/superadmin-api-access-keys-approved-reference-data.seed.ts`
- `keys-services/superadmin-api-access-keys-api-key-create.service.ts`
- `keys-services/superadmin-api-access-keys-api-key-list-query.service.ts`
- `keys-services/superadmin-api-access-keys-api-key-revoke.service.ts`
- `keys-services/superadmin-api-access-keys-api-key-rotate.service.ts`
- `keys-services/superadmin-api-access-keys-authorization.service.ts`
- `keys-services/superadmin-api-access-keys-orchestrator.service.ts`
- `keys-tests/fixtures/mock-scenarios.ts`
- `keys-tests/harness/api-access-keys.harness.ts`
- `keys-tests/harness/api-access-keys.seed.ts`
- `keys-tests/integration/superadmin-api-access-keys-authorization.integration.spec.ts`
- `keys-tests/integration/superadmin-api-access-keys-frontend-contract.integration.spec.ts`
- `keys-tests/integration/superadmin-api-access-keys-idempotency.integration.spec.ts`
- `keys-tests/integration/superadmin-api-access-keys-scope-isolation.integration.spec.ts`
- `keys-tests/unit/superadmin-api-access-keys-authorization.service.spec.ts`
- `keys-tests/unit/superadmin-api-access-keys-command-workflows.spec.ts`
- `keys-tests/unit/superadmin-api-access-keys-query-workflows.spec.ts`
- `keys-tests/unit/superadmin-api-access-keys-response.mapper.spec.ts`
- `keys-types/superadmin-api-access-keys-types.ts`
- `required-core-contracts.json`
- `superadmin-api-access-keys-collection.json`
- `superadmin-api-access-keys-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey.

API key issuance, list, rotation and revocation only; rate policy moved to own proposed domain.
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
API key issuance, list, rotation and revocation only; rate policy moved to own proposed domain.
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
