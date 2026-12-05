---
feature: "superadmin_integrations-logs"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "integrations-logs-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# integrations-logs backend feature map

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
- `integrations-logs-backend-contract.md`
- `integrations-logs-backend-feature.md`
- `integrations-logs-backend-forbidden.md`
- `integrations-logs.module.ts`
- `logs-constants/superadmin-integrations-logs-constants.ts`
- `logs-controllers/superadmin-integrations-logs-query.controller.ts`
- `logs-domain/superadmin-integrations-logs-read-model.domain.ts`
- `logs-dto/superadmin-integrations-logs-filter.dto.ts`
- `logs-dto/superadmin-integrations-logs-integration-log-list-response.dto.ts`
- `logs-exceptions/superadmin-integrations-logs-exceptions.ts`
- `logs-locales/en/superadmin-integrations-logs-errors.json`
- `logs-locales/en/superadmin-integrations-logs-messages.json`
- `logs-locales/hi/superadmin-integrations-logs-errors.json`
- `logs-locales/hi/superadmin-integrations-logs-messages.json`
- `logs-mappers/superadmin-integrations-logs-rag.mapper.ts`
- `logs-mappers/superadmin-integrations-logs-response.mapper.ts`
- `logs-repositories/superadmin-integrations-logs-read.repository.ts`
- `logs-repositories/superadmin-integrations-logs-search.repository.ts`
- `logs-services/superadmin-integrations-logs-authorization.service.ts`
- `logs-services/superadmin-integrations-logs-integration-log-list-query.service.ts`
- `logs-tests/fixtures/mock-scenarios.ts`
- `logs-tests/harness/integrations-logs.harness.ts`
- `logs-tests/harness/integrations-logs.seed.ts`
- `logs-tests/integration/superadmin-integrations-logs-authorization.integration.spec.ts`
- `logs-tests/integration/superadmin-integrations-logs-frontend-contract.integration.spec.ts`
- `logs-tests/integration/superadmin-integrations-logs-scope-isolation.integration.spec.ts`
- `logs-tests/unit/superadmin-integrations-logs-authorization.service.spec.ts`
- `logs-tests/unit/superadmin-integrations-logs-query-workflows.spec.ts`
- `logs-tests/unit/superadmin-integrations-logs-response.mapper.spec.ts`
- `logs-types/superadmin-integrations-logs-types.ts`
- `required-core-contracts.json`
- `superadmin-integrations-logs-collection.json`
- `superadmin-integrations-logs-dependencies.md`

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
