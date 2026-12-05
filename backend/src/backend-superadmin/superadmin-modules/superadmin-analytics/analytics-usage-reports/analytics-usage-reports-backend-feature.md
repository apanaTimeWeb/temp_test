---
feature: "superadmin_analytics-usage-reports"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "analytics-usage-reports-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# analytics-usage-reports backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/api/superadmin_analytics_usage_reports.api.ts

Relevant client functions: fetchUsageReportsOverview, requestUsageReportExport.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `analytics-usage-reports-backend-contract.md`
- `analytics-usage-reports-backend-feature.md`
- `analytics-usage-reports-backend-forbidden.md`
- `analytics-usage-reports.module.ts`
- `contracts/core-contracts.stub.ts`
- `required-core-contracts.json`
- `superadmin-analytics-usage-reports-collection.json`
- `superadmin-analytics-usage-reports-dependencies.md`
- `usage-reports-constants/superadmin-analytics-usage-reports-constants.ts`
- `usage-reports-constants/superadmin-analytics-usage-reports-events.constants.ts`
- `usage-reports-controllers/superadmin-analytics-usage-reports-command.controller.ts`
- `usage-reports-controllers/superadmin-analytics-usage-reports-query.controller.ts`
- `usage-reports-domain/superadmin-analytics-usage-reports-read-model.domain.ts`
- `usage-reports-dto/superadmin-analytics-usage-reports-command-response.dto.ts`
- `usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.ts`
- `usage-reports-dto/superadmin-analytics-usage-reports-usage-report-export-request.dto.ts`
- `usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.ts`
- `usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.ts`
- `usage-reports-jobs/superadmin-analytics-usage-reports-report-export.processor.ts`
- `usage-reports-locales/en/superadmin-analytics-usage-reports-errors.json`
- `usage-reports-locales/en/superadmin-analytics-usage-reports-messages.json`
- `usage-reports-locales/hi/superadmin-analytics-usage-reports-errors.json`
- `usage-reports-locales/hi/superadmin-analytics-usage-reports-messages.json`
- `usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.ts`
- `usage-reports-mappers/superadmin-analytics-usage-reports-response.mapper.ts`
- `usage-reports-repositories/superadmin-analytics-usage-reports-analytics.repository.ts`
- `usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.ts`
- `usage-reports-repositories/superadmin-analytics-usage-reports-search.repository.ts`
- `usage-reports-services/superadmin-analytics-usage-reports-authorization.service.ts`
- `usage-reports-services/superadmin-analytics-usage-reports-execution-authorization.service.ts`
- `usage-reports-services/superadmin-analytics-usage-reports-usage-report-export.service.ts`
- `usage-reports-services/superadmin-analytics-usage-reports-usage-report-overview-query.service.ts`
- `usage-reports-tests/fixtures/mock-scenarios.ts`
- `usage-reports-tests/harness/analytics-usage-reports.harness.ts`
- `usage-reports-tests/harness/analytics-usage-reports.seed.ts`
- `usage-reports-tests/integration/superadmin-analytics-usage-reports-authorization.integration.spec.ts`
- `usage-reports-tests/integration/superadmin-analytics-usage-reports-frontend-contract.integration.spec.ts`
- `usage-reports-tests/integration/superadmin-analytics-usage-reports-idempotency.integration.spec.ts`
- `usage-reports-tests/integration/superadmin-analytics-usage-reports-scope-isolation.integration.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-authorization.service.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-command-workflows.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-execution-authorization.service.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-query-workflows.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-report-export.processor.spec.ts`
- `usage-reports-tests/unit/superadmin-analytics-usage-reports-response.mapper.spec.ts`
- `usage-reports-types/superadmin-analytics-usage-reports-owner-command-port.type.ts`
- `usage-reports-types/superadmin-analytics-usage-reports-types.ts`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/api/superadmin_analytics_usage_reports.api.ts

Relevant client functions: fetchUsageReportsOverview, requestUsageReportExport.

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
