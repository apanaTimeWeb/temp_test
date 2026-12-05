---
feature: "superadmin_integration-entitlements-plan-access"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "integration-entitlements-plan-access-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# integration-entitlements-plan-access backend feature map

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
- `integration-entitlements-plan-access-backend-contract.md`
- `integration-entitlements-plan-access-backend-feature.md`
- `integration-entitlements-plan-access-backend-forbidden.md`
- `integration-entitlements-plan-access.module.ts`
- `plan-access-constants/superadmin-integration-entitlements-plan-access-constants.ts`
- `plan-access-constants/superadmin-integration-entitlements-plan-access-events.constants.ts`
- `plan-access-controllers/superadmin-integration-entitlements-plan-access-command.controller.ts`
- `plan-access-controllers/superadmin-integration-entitlements-plan-access-query.controller.ts`
- `plan-access-domain/superadmin-integration-entitlements-plan-access-plan-provider-entitlement.domain.ts`
- `plan-access-domain/superadmin-integration-entitlements-plan-access-read-model.domain.ts`
- `plan-access-dto/superadmin-integration-entitlements-plan-access-command-response.dto.ts`
- `plan-access-dto/superadmin-integration-entitlements-plan-access-plan-entitlement-list-response.dto.ts`
- `plan-access-dto/superadmin-integration-entitlements-plan-access-plan-entitlement-update-request.dto.ts`
- `plan-access-exceptions/superadmin-integration-entitlements-plan-access-exceptions.ts`
- `plan-access-locales/en/superadmin-integration-entitlements-plan-access-errors.json`
- `plan-access-locales/en/superadmin-integration-entitlements-plan-access-messages.json`
- `plan-access-locales/hi/superadmin-integration-entitlements-plan-access-errors.json`
- `plan-access-locales/hi/superadmin-integration-entitlements-plan-access-messages.json`
- `plan-access-mappers/superadmin-integration-entitlements-plan-access-plan-provider-entitlement.mapper.ts`
- `plan-access-mappers/superadmin-integration-entitlements-plan-access-rag.mapper.ts`
- `plan-access-mappers/superadmin-integration-entitlements-plan-access-response.mapper.ts`
- `plan-access-migrations/.gitkeep`
- `plan-access-repositories/superadmin-integration-entitlements-plan-access-plan-provider-entitlement.entity.ts`
- `plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.ts`
- `plan-access-repositories/superadmin-integration-entitlements-plan-access-write.repository.ts`
- `plan-access-services/superadmin-integration-entitlements-plan-access-authorization.service.ts`
- `plan-access-services/superadmin-integration-entitlements-plan-access-plan-entitlement-list-query.service.ts`
- `plan-access-services/superadmin-integration-entitlements-plan-access-plan-entitlement-update.service.ts`
- `plan-access-tests/fixtures/mock-scenarios.ts`
- `plan-access-tests/harness/integration-entitlements-plan-access.harness.ts`
- `plan-access-tests/harness/integration-entitlements-plan-access.seed.ts`
- `plan-access-tests/integration/superadmin-integration-entitlements-plan-access-authorization.integration.spec.ts`
- `plan-access-tests/integration/superadmin-integration-entitlements-plan-access-frontend-contract.integration.spec.ts`
- `plan-access-tests/integration/superadmin-integration-entitlements-plan-access-idempotency.integration.spec.ts`
- `plan-access-tests/integration/superadmin-integration-entitlements-plan-access-scope-isolation.integration.spec.ts`
- `plan-access-tests/unit/superadmin-integration-entitlements-plan-access-authorization.service.spec.ts`
- `plan-access-tests/unit/superadmin-integration-entitlements-plan-access-command-workflows.spec.ts`
- `plan-access-tests/unit/superadmin-integration-entitlements-plan-access-query-workflows.spec.ts`
- `plan-access-tests/unit/superadmin-integration-entitlements-plan-access-response.mapper.spec.ts`
- `plan-access-types/superadmin-integration-entitlements-plan-access-types.ts`
- `required-core-contracts.json`
- `superadmin-integration-entitlements-plan-access-collection.json`
- `superadmin-integration-entitlements-plan-access-dependencies.md`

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
