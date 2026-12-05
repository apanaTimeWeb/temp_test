---
feature: "superadmin_analytics-security-reports"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "analytics-security-reports-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# analytics-security-reports backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_security_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_security_reports/api/superadmin_analytics_security_reports.api.ts

Relevant client functions: fetchSecurityReportsOverview, requestSecurityReportExport.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `analytics-security-reports-backend-contract.md`
- `analytics-security-reports-backend-feature.md`
- `analytics-security-reports-backend-forbidden.md`
- `analytics-security-reports.module.ts`
- `contracts/core-contracts.stub.ts`
- `required-core-contracts.json`
- `security-reports-constants/superadmin-analytics-security-reports-constants.ts`
- `security-reports-constants/superadmin-analytics-security-reports-events.constants.ts`
- `security-reports-controllers/superadmin-analytics-security-reports-command.controller.ts`
- `security-reports-controllers/superadmin-analytics-security-reports-query.controller.ts`
- `security-reports-domain/superadmin-analytics-security-reports-read-model.domain.ts`
- `security-reports-dto/superadmin-analytics-security-reports-command-response.dto.ts`
- `security-reports-dto/superadmin-analytics-security-reports-filter.dto.ts`
- `security-reports-dto/superadmin-analytics-security-reports-security-report-export-request.dto.ts`
- `security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.ts`
- `security-reports-exceptions/superadmin-analytics-security-reports-exceptions.ts`
- `security-reports-jobs/superadmin-analytics-security-reports-report-export.processor.ts`
- `security-reports-locales/en/superadmin-analytics-security-reports-errors.json`
- `security-reports-locales/en/superadmin-analytics-security-reports-messages.json`
- `security-reports-locales/hi/superadmin-analytics-security-reports-errors.json`
- `security-reports-locales/hi/superadmin-analytics-security-reports-messages.json`
- `security-reports-mappers/superadmin-analytics-security-reports-rag.mapper.ts`
- `security-reports-mappers/superadmin-analytics-security-reports-response.mapper.ts`
- `security-reports-repositories/superadmin-analytics-security-reports-analytics.repository.ts`
- `security-reports-repositories/superadmin-analytics-security-reports-read.repository.ts`
- `security-reports-repositories/superadmin-analytics-security-reports-search.repository.ts`
- `security-reports-services/superadmin-analytics-security-reports-authorization.service.ts`
- `security-reports-services/superadmin-analytics-security-reports-execution-authorization.service.ts`
- `security-reports-services/superadmin-analytics-security-reports-security-report-export.service.ts`
- `security-reports-services/superadmin-analytics-security-reports-security-report-overview-query.service.ts`
- `security-reports-tests/fixtures/mock-scenarios.ts`
- `security-reports-tests/harness/analytics-security-reports.harness.ts`
- `security-reports-tests/harness/analytics-security-reports.seed.ts`
- `security-reports-tests/integration/superadmin-analytics-security-reports-authorization.integration.spec.ts`
- `security-reports-tests/integration/superadmin-analytics-security-reports-frontend-contract.integration.spec.ts`
- `security-reports-tests/integration/superadmin-analytics-security-reports-idempotency.integration.spec.ts`
- `security-reports-tests/integration/superadmin-analytics-security-reports-scope-isolation.integration.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-authorization.service.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-command-workflows.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-execution-authorization.service.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-query-workflows.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-report-export.processor.spec.ts`
- `security-reports-tests/unit/superadmin-analytics-security-reports-response.mapper.spec.ts`
- `security-reports-types/superadmin-analytics-security-reports-owner-command-port.type.ts`
- `security-reports-types/superadmin-analytics-security-reports-types.ts`
- `superadmin-analytics-security-reports-collection.json`
- `superadmin-analytics-security-reports-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_analytics/analytics_security_reports/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_analytics/analytics_security_reports/api/superadmin_analytics_security_reports.api.ts

Relevant client functions: fetchSecurityReportsOverview, requestSecurityReportExport.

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
