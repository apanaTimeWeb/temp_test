---
feature: "superadmin_analytics-platform-reports"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "analytics-platform-reports-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# analytics-platform-reports backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/api/superadmin_analytics_platform_reports.api.ts

Relevant client functions: fetchPlatformReportsOverview, requestPlatformReportExport.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `analytics-platform-reports-backend-contract.md`
- `analytics-platform-reports-backend-feature.md`
- `analytics-platform-reports-backend-forbidden.md`
- `analytics-platform-reports.module.ts`
- `contracts/core-contracts.stub.ts`
- `platform-reports-constants/superadmin-analytics-platform-reports-constants.ts`
- `platform-reports-constants/superadmin-analytics-platform-reports-events.constants.ts`
- `platform-reports-controllers/superadmin-analytics-platform-reports-command.controller.ts`
- `platform-reports-controllers/superadmin-analytics-platform-reports-query.controller.ts`
- `platform-reports-domain/superadmin-analytics-platform-reports-read-model.domain.ts`
- `platform-reports-dto/superadmin-analytics-platform-reports-command-response.dto.ts`
- `platform-reports-dto/superadmin-analytics-platform-reports-filter.dto.ts`
- `platform-reports-dto/superadmin-analytics-platform-reports-platform-report-export-request.dto.ts`
- `platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.ts`
- `platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.ts`
- `platform-reports-jobs/superadmin-analytics-platform-reports-report-export.processor.ts`
- `platform-reports-locales/en/superadmin-analytics-platform-reports-errors.json`
- `platform-reports-locales/en/superadmin-analytics-platform-reports-messages.json`
- `platform-reports-locales/hi/superadmin-analytics-platform-reports-errors.json`
- `platform-reports-locales/hi/superadmin-analytics-platform-reports-messages.json`
- `platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.ts`
- `platform-reports-mappers/superadmin-analytics-platform-reports-response.mapper.ts`
- `platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.ts`
- `platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.ts`
- `platform-reports-repositories/superadmin-analytics-platform-reports-search.repository.ts`
- `platform-reports-services/superadmin-analytics-platform-reports-authorization.service.ts`
- `platform-reports-services/superadmin-analytics-platform-reports-execution-authorization.service.ts`
- `platform-reports-services/superadmin-analytics-platform-reports-platform-report-export.service.ts`
- `platform-reports-services/superadmin-analytics-platform-reports-platform-report-overview-query.service.ts`
- `platform-reports-tests/fixtures/mock-scenarios.ts`
- `platform-reports-tests/harness/analytics-platform-reports.harness.ts`
- `platform-reports-tests/harness/analytics-platform-reports.seed.ts`
- `platform-reports-tests/integration/superadmin-analytics-platform-reports-authorization.integration.spec.ts`
- `platform-reports-tests/integration/superadmin-analytics-platform-reports-frontend-contract.integration.spec.ts`
- `platform-reports-tests/integration/superadmin-analytics-platform-reports-idempotency.integration.spec.ts`
- `platform-reports-tests/integration/superadmin-analytics-platform-reports-scope-isolation.integration.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-authorization.service.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-command-workflows.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-execution-authorization.service.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-query-workflows.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-report-export.processor.spec.ts`
- `platform-reports-tests/unit/superadmin-analytics-platform-reports-response.mapper.spec.ts`
- `platform-reports-types/superadmin-analytics-platform-reports-owner-command-port.type.ts`
- `platform-reports-types/superadmin-analytics-platform-reports-types.ts`
- `required-core-contracts.json`
- `superadmin-analytics-platform-reports-collection.json`
- `superadmin-analytics-platform-reports-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/api/superadmin_analytics_platform_reports.api.ts

Relevant client functions: fetchPlatformReportsOverview, requestPlatformReportExport.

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
