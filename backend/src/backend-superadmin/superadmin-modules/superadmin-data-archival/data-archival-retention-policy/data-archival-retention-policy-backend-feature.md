---
feature: "superadmin_data-archival-retention-policy"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "data-archival-retention-policy-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# data-archival-retention-policy backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts

Relevant client functions: fetchArchiveOverview, fetchRetentionRules, updateRetentionRule, fetchArchivedRecords, unarchiveRecord, toggleLegalHold.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `data-archival-retention-policy-backend-contract.md`
- `data-archival-retention-policy-backend-feature.md`
- `data-archival-retention-policy-backend-forbidden.md`
- `data-archival-retention-policy.module.ts`
- `required-core-contracts.json`
- `retention-policy-constants/superadmin-data-archival-retention-policy-constants.ts`
- `retention-policy-constants/superadmin-data-archival-retention-policy-events.constants.ts`
- `retention-policy-controllers/superadmin-data-archival-retention-policy-command.controller.ts`
- `retention-policy-controllers/superadmin-data-archival-retention-policy-query.controller.ts`
- `retention-policy-domain/superadmin-data-archival-retention-policy-archive-record.domain.ts`
- `retention-policy-domain/superadmin-data-archival-retention-policy-legal-hold.domain.ts`
- `retention-policy-domain/superadmin-data-archival-retention-policy-read-model.domain.ts`
- `retention-policy-domain/superadmin-data-archival-retention-policy-retention-rule.domain.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-archive-overview-response.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-archived-records-response.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-command-response.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-filter.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-legal-hold-toggle-request.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-record-unarchive-request.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-retention-rule-update-request.dto.ts`
- `retention-policy-dto/superadmin-data-archival-retention-policy-retention-rules-response.dto.ts`
- `retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.ts`
- `retention-policy-jobs/superadmin-data-archival-retention-policy-retention-enforcement.processor.ts`
- `retention-policy-locales/en/superadmin-data-archival-retention-policy-errors.json`
- `retention-policy-locales/en/superadmin-data-archival-retention-policy-messages.json`
- `retention-policy-locales/hi/superadmin-data-archival-retention-policy-errors.json`
- `retention-policy-locales/hi/superadmin-data-archival-retention-policy-messages.json`
- `retention-policy-mappers/superadmin-data-archival-retention-policy-archive-record.mapper.ts`
- `retention-policy-mappers/superadmin-data-archival-retention-policy-legal-hold.mapper.ts`
- `retention-policy-mappers/superadmin-data-archival-retention-policy-rag.mapper.ts`
- `retention-policy-mappers/superadmin-data-archival-retention-policy-response.mapper.ts`
- `retention-policy-mappers/superadmin-data-archival-retention-policy-retention-rule.mapper.ts`
- `retention-policy-migrations/.gitkeep`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-archive-record.entity.ts`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-legal-hold.entity.ts`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.ts`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-retention-rule.entity.ts`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-search.repository.ts`
- `retention-policy-repositories/superadmin-data-archival-retention-policy-write.repository.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-archive-overview-query.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-archived-records-query.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-authorization.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-execution-authorization.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-legal-hold-toggle.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-orchestrator.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-record-unarchive.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-retention-rule-update.service.ts`
- `retention-policy-services/superadmin-data-archival-retention-policy-retention-rules-query.service.ts`
- `retention-policy-tests/fixtures/mock-scenarios.ts`
- `retention-policy-tests/harness/data-archival-retention-policy.harness.ts`
- `retention-policy-tests/harness/data-archival-retention-policy.seed.ts`
- `retention-policy-tests/integration/superadmin-data-archival-retention-policy-authorization.integration.spec.ts`
- `retention-policy-tests/integration/superadmin-data-archival-retention-policy-frontend-contract.integration.spec.ts`
- `retention-policy-tests/integration/superadmin-data-archival-retention-policy-idempotency.integration.spec.ts`
- `retention-policy-tests/integration/superadmin-data-archival-retention-policy-scope-isolation.integration.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-authorization.service.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-command-workflows.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-execution-authorization.service.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-query-workflows.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-response.mapper.spec.ts`
- `retention-policy-tests/unit/superadmin-data-archival-retention-policy-retention-enforcement.processor.spec.ts`
- `retention-policy-types/superadmin-data-archival-retention-policy-types.ts`
- `superadmin-data-archival-retention-policy-collection.json`
- `superadmin-data-archival-retention-policy-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts

Relevant client functions: fetchArchiveOverview, fetchRetentionRules, updateRetentionRule, fetchArchivedRecords, unarchiveRecord, toggleLegalHold.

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
