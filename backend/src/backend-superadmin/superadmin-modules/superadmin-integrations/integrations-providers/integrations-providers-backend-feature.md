---
feature: "superadmin_integrations-providers"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "integrations-providers-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# integrations-providers backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `integrations-providers-backend-contract.md`
- `integrations-providers-backend-feature.md`
- `integrations-providers-backend-forbidden.md`
- `integrations-providers.module.ts`
- `providers-adapters/superadmin-integrations-providers-provider-connectivity.adapter.ts`
- `providers-constants/superadmin-integrations-providers-constants.ts`
- `providers-constants/superadmin-integrations-providers-events.constants.ts`
- `providers-controllers/superadmin-integrations-providers-command.controller.ts`
- `providers-controllers/superadmin-integrations-providers-query.controller.ts`
- `providers-domain/superadmin-integrations-providers-integration-provider.domain.ts`
- `providers-domain/superadmin-integrations-providers-read-model.domain.ts`
- `providers-dto/superadmin-integrations-providers-command-response.dto.ts`
- `providers-dto/superadmin-integrations-providers-filter.dto.ts`
- `providers-dto/superadmin-integrations-providers-provider-list-response.dto.ts`
- `providers-dto/superadmin-integrations-providers-provider-ping-request.dto.ts`
- `providers-dto/superadmin-integrations-providers-provider-toggle-request.dto.ts`
- `providers-dto/superadmin-integrations-providers-provider-update-request.dto.ts`
- `providers-exceptions/superadmin-integrations-providers-exceptions.ts`
- `providers-locales/en/superadmin-integrations-providers-errors.json`
- `providers-locales/en/superadmin-integrations-providers-messages.json`
- `providers-locales/hi/superadmin-integrations-providers-errors.json`
- `providers-locales/hi/superadmin-integrations-providers-messages.json`
- `providers-mappers/superadmin-integrations-providers-integration-provider.mapper.ts`
- `providers-mappers/superadmin-integrations-providers-rag.mapper.ts`
- `providers-mappers/superadmin-integrations-providers-response.mapper.ts`
- `providers-migrations/.gitkeep`
- `providers-repositories/superadmin-integrations-providers-integration-provider.entity.ts`
- `providers-repositories/superadmin-integrations-providers-read.repository.ts`
- `providers-repositories/superadmin-integrations-providers-search.repository.ts`
- `providers-repositories/superadmin-integrations-providers-write.repository.ts`
- `providers-services/superadmin-integrations-providers-authorization.service.ts`
- `providers-services/superadmin-integrations-providers-provider-list-query.service.ts`
- `providers-services/superadmin-integrations-providers-provider-ping.service.ts`
- `providers-services/superadmin-integrations-providers-provider-toggle.service.ts`
- `providers-services/superadmin-integrations-providers-provider-update.service.ts`
- `providers-tests/fixtures/mock-scenarios.ts`
- `providers-tests/harness/integrations-providers.harness.ts`
- `providers-tests/harness/integrations-providers.seed.ts`
- `providers-tests/integration/superadmin-integrations-providers-authorization.integration.spec.ts`
- `providers-tests/integration/superadmin-integrations-providers-frontend-contract.integration.spec.ts`
- `providers-tests/integration/superadmin-integrations-providers-idempotency.integration.spec.ts`
- `providers-tests/integration/superadmin-integrations-providers-scope-isolation.integration.spec.ts`
- `providers-tests/unit/superadmin-integrations-providers-authorization.service.spec.ts`
- `providers-tests/unit/superadmin-integrations-providers-command-workflows.spec.ts`
- `providers-tests/unit/superadmin-integrations-providers-provider-connectivity.adapter.spec.ts`
- `providers-tests/unit/superadmin-integrations-providers-query-workflows.spec.ts`
- `providers-tests/unit/superadmin-integrations-providers-response.mapper.spec.ts`
- `providers-types/superadmin-integrations-providers-types.ts`
- `required-core-contracts.json`
- `superadmin-integrations-providers-collection.json`
- `superadmin-integrations-providers-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits.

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
