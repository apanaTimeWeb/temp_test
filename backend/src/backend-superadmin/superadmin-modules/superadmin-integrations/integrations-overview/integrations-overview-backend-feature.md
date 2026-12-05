---
feature: "superadmin_integrations-overview"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "integrations-overview-backend-contract.md"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# integrations-overview — structural draft

STRUCTURAL_SCAFFOLD_ONLY — NOT IMPLEMENTED; NOT TESTED; NOT REGISTERED.

## 1. Scope and Non-Scope
Proposed boundary: integrations-overview. Only the owning capability is in scope; no sibling implementation or global host infrastructure.
- Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts
  - Client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

## 2. Sub-Module Directory & Component Inventory
- `contracts/core-contracts.stub.ts`
- `overview-constants/superadmin-integrations-overview-constants.ts`
- `overview-controllers/superadmin-integrations-overview-query.controller.ts`
- `overview-domain/superadmin-integrations-overview-read-model.domain.ts`
- `overview-dto/superadmin-integrations-overview-integration-summary-response.dto.ts`
- `overview-exceptions/superadmin-integrations-overview-exceptions.ts`
- `overview-locales/en/superadmin-integrations-overview-errors.json`
- `overview-locales/en/superadmin-integrations-overview-messages.json`
- `overview-locales/hi/superadmin-integrations-overview-errors.json`
- `overview-locales/hi/superadmin-integrations-overview-messages.json`
- `overview-mappers/superadmin-integrations-overview-rag.mapper.ts`
- `overview-mappers/superadmin-integrations-overview-response.mapper.ts`
- `overview-repositories/superadmin-integrations-overview-analytics.repository.ts`
- `overview-repositories/superadmin-integrations-overview-read.repository.ts`
- `overview-services/superadmin-integrations-overview-authorization.service.ts`
- `overview-services/superadmin-integrations-overview-integration-summary-query.service.ts`
- `overview-tests/fixtures/mock-scenarios.ts`
- `overview-tests/harness/integrations-overview.harness.ts`
- `overview-tests/harness/integrations-overview.seed.ts`
- `overview-tests/integration/superadmin-integrations-overview-authorization.integration.spec.ts`
- `overview-tests/integration/superadmin-integrations-overview-frontend-contract.integration.spec.ts`
- `overview-tests/integration/superadmin-integrations-overview-scope-isolation.integration.spec.ts`
- `overview-tests/unit/superadmin-integrations-overview-authorization.service.spec.ts`
- `overview-tests/unit/superadmin-integrations-overview-query-workflows.spec.ts`
- `overview-tests/unit/superadmin-integrations-overview-response.mapper.spec.ts`
- `overview-types/superadmin-integrations-overview-types.ts`
- `AI_REPAIR_SCOPE.md`
- `integrations-overview-backend-contract.md`
- `integrations-overview-backend-feature.md`
- `integrations-overview-backend-forbidden.md`
- `integrations-overview.module.ts`
- `required-core-contracts.json`
- `superadmin-integrations-overview-collection.json`
- `superadmin-integrations-overview-dependencies.md`

## 3. Controller & Endpoint Inventory
- Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts
  - Client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED
No server endpoint has been created.

## 4. Frozen API Contract
Rule 67 contract freeze pending. No request/response shape asserted.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Implementation evidence pending; do not infer a contract from the reserved path.

## 6. Query & Mutation Flow / Key Sequences
Implementation evidence pending; do not infer a contract from the reserved path.

## 7. Permissions, RBAC & Tenant Isolation Rules
Implementation evidence pending; do not infer a contract from the reserved path.

## 8. Data and State Architecture
Implementation evidence pending; do not infer a contract from the reserved path.

## 9. Repository Layer & Query Methods
Implementation evidence pending; do not infer a contract from the reserved path.

## 10. Caching Strategy & Redis Key Registry
Implementation evidence pending; do not infer a contract from the reserved path.

## 11. Event Emitter & Consumer Registry
Implementation evidence pending; do not infer a contract from the reserved path.

## 12. Background Jobs & Distributed Queue Tasks
Implementation evidence pending; do not infer a contract from the reserved path.

## 13. Concurrency, Locks & Idempotency Rules
Implementation evidence pending; do not infer a contract from the reserved path.

## 14. Error & Exception Registry
Implementation evidence pending; do not infer a contract from the reserved path.

## 15. Security, PII & Audit Logging Requirements
Implementation evidence pending; do not infer a contract from the reserved path.

## 16. Approved External & Infrastructure Dependencies
Implementation evidence pending; do not infer a contract from the reserved path.

## 17. File Responsibility Map & Architecture Exceptions
Implementation evidence pending; do not infer a contract from the reserved path.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
Implementation evidence pending; do not infer a contract from the reserved path.

## 19. Rule Compliance Checklist (35+ Verification Items)
All implementation compliance gates NOT_VERIFIED; source/test files are reservations only.

## 20. Standalone Run, Mock & Test Harness
Harness and eight-state catalog are reserved. No tests run.

## 21. Module Portability & Host Integration Guide
Module and host wiring not registered; no portability claim.

## 22. Frontend Integration & Contract Verification
Implementation evidence pending; do not infer a contract from the reserved path.
