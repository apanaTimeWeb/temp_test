---
feature: "superadmin_features-overview"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "features-overview-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# features-overview backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts

Relevant client functions: fetchPlatformModuleStates, updatePlatformToggle, simulateFeaturesApiGuard.

Platform defaults and guard simulation; tenant overrides moved. Plan entitlements/branch operations are unresolved, not approved.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `features-overview-backend-contract.md`
- `features-overview-backend-feature.md`
- `features-overview-backend-forbidden.md`
- `features-overview.module.ts`
- `overview-constants/superadmin-features-overview-constants.ts`
- `overview-constants/superadmin-features-overview-events.constants.ts`
- `overview-controllers/superadmin-features-overview-command.controller.ts`
- `overview-controllers/superadmin-features-overview-query.controller.ts`
- `overview-domain/superadmin-features-overview-platform-feature-default.domain.ts`
- `overview-domain/superadmin-features-overview-read-model.domain.ts`
- `overview-dto/superadmin-features-overview-api-guard-simulation-request.dto.ts`
- `overview-dto/superadmin-features-overview-command-response.dto.ts`
- `overview-dto/superadmin-features-overview-filter.dto.ts`
- `overview-dto/superadmin-features-overview-plan-entitlement-update-request.dto.ts`
- `overview-dto/superadmin-features-overview-platform-module-state-response.dto.ts`
- `overview-dto/superadmin-features-overview-platform-toggle-request.dto.ts`
- `overview-exceptions/superadmin-features-overview-exceptions.ts`
- `overview-locales/en/superadmin-features-overview-errors.json`
- `overview-locales/en/superadmin-features-overview-messages.json`
- `overview-locales/hi/superadmin-features-overview-errors.json`
- `overview-locales/hi/superadmin-features-overview-messages.json`
- `overview-mappers/superadmin-features-overview-platform-feature-default.mapper.ts`
- `overview-mappers/superadmin-features-overview-rag.mapper.ts`
- `overview-mappers/superadmin-features-overview-response.mapper.ts`
- `overview-migrations/.gitkeep`
- `overview-repositories/superadmin-features-overview-platform-feature-default.entity.ts`
- `overview-repositories/superadmin-features-overview-read.repository.ts`
- `overview-repositories/superadmin-features-overview-search.repository.ts`
- `overview-repositories/superadmin-features-overview-write.repository.ts`
- `overview-seeds/superadmin-features-overview-approved-reference-data.seed.ts`
- `overview-services/superadmin-features-overview-api-guard-simulation.service.ts`
- `overview-services/superadmin-features-overview-authorization.service.ts`
- `overview-services/superadmin-features-overview-plan-entitlement-update.service.ts`
- `overview-services/superadmin-features-overview-platform-module-state-query.service.ts`
- `overview-services/superadmin-features-overview-platform-toggle.service.ts`
- `overview-tests/fixtures/mock-scenarios.ts`
- `overview-tests/harness/features-overview.harness.ts`
- `overview-tests/harness/features-overview.seed.ts`
- `overview-tests/integration/superadmin-features-overview-authorization.integration.spec.ts`
- `overview-tests/integration/superadmin-features-overview-frontend-contract.integration.spec.ts`
- `overview-tests/integration/superadmin-features-overview-idempotency.integration.spec.ts`
- `overview-tests/integration/superadmin-features-overview-scope-isolation.integration.spec.ts`
- `overview-tests/unit/superadmin-features-overview-authorization.service.spec.ts`
- `overview-tests/unit/superadmin-features-overview-command-workflows.spec.ts`
- `overview-tests/unit/superadmin-features-overview-query-workflows.spec.ts`
- `overview-tests/unit/superadmin-features-overview-response.mapper.spec.ts`
- `overview-types/superadmin-features-overview-types.ts`
- `required-core-contracts.json`
- `superadmin-features-overview-collection.json`
- `superadmin-features-overview-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts

Relevant client functions: fetchPlatformModuleStates, updatePlatformToggle, simulateFeaturesApiGuard.

Platform defaults and guard simulation; tenant overrides moved. Plan entitlements/branch operations are unresolved, not approved.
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
Platform defaults and guard simulation; tenant overrides moved. Plan entitlements/branch operations are unresolved, not approved.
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
