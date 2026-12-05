---
feature: "superadmin_dashboard-overview"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "dashboard-overview-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# dashboard-overview backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_dashboard/dashboard_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api.ts

Relevant client functions: fetchSuperadminDashboardOverview, fetchSuperadminDashboardOverviewById.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `dashboard-overview-backend-contract.md`
- `dashboard-overview-backend-feature.md`
- `dashboard-overview-backend-forbidden.md`
- `dashboard-overview.module.ts`
- `overview-constants/superadmin-dashboard-overview-constants.ts`
- `overview-controllers/superadmin-dashboard-overview-query.controller.ts`
- `overview-domain/superadmin-dashboard-overview-read-model.domain.ts`
- `overview-dto/superadmin-dashboard-overview-dashboard-detail-response.dto.ts`
- `overview-dto/superadmin-dashboard-overview-library-summary-response.dto.ts`
- `overview-dto/superadmin-dashboard-overview-platform-metrics-response.dto.ts`
- `overview-exceptions/superadmin-dashboard-overview-exceptions.ts`
- `overview-locales/en/superadmin-dashboard-overview-errors.json`
- `overview-locales/en/superadmin-dashboard-overview-messages.json`
- `overview-locales/hi/superadmin-dashboard-overview-errors.json`
- `overview-locales/hi/superadmin-dashboard-overview-messages.json`
- `overview-mappers/superadmin-dashboard-overview-rag.mapper.ts`
- `overview-mappers/superadmin-dashboard-overview-response.mapper.ts`
- `overview-repositories/superadmin-dashboard-overview-analytics.repository.ts`
- `overview-repositories/superadmin-dashboard-overview-read.repository.ts`
- `overview-services/superadmin-dashboard-overview-authorization.service.ts`
- `overview-services/superadmin-dashboard-overview-dashboard-detail-query.service.ts`
- `overview-services/superadmin-dashboard-overview-library-summary-query.service.ts`
- `overview-services/superadmin-dashboard-overview-platform-metrics-query.service.ts`
- `overview-tests/fixtures/mock-scenarios.ts`
- `overview-tests/harness/dashboard-overview.harness.ts`
- `overview-tests/harness/dashboard-overview.seed.ts`
- `overview-tests/integration/superadmin-dashboard-overview-authorization.integration.spec.ts`
- `overview-tests/integration/superadmin-dashboard-overview-frontend-contract.integration.spec.ts`
- `overview-tests/integration/superadmin-dashboard-overview-scope-isolation.integration.spec.ts`
- `overview-tests/unit/superadmin-dashboard-overview-authorization.service.spec.ts`
- `overview-tests/unit/superadmin-dashboard-overview-query-workflows.spec.ts`
- `overview-tests/unit/superadmin-dashboard-overview-response.mapper.spec.ts`
- `overview-types/superadmin-dashboard-overview-types.ts`
- `required-core-contracts.json`
- `superadmin-dashboard-overview-collection.json`
- `superadmin-dashboard-overview-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_dashboard/dashboard_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api.ts

Relevant client functions: fetchSuperadminDashboardOverview, fetchSuperadminDashboardOverviewById.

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
