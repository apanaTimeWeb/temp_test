---
feature: "superadmin_import-migration"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "import-migration-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# import-migration backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts

Relevant client functions: fetchImportOverview, fetchImportBatches, runPreflightValidation, commitImportBatch, rollbackImportBatch, downloadImportErrorCsv.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `import-migration-backend-contract.md`
- `import-migration-backend-feature.md`
- `import-migration-backend-forbidden.md`
- `import-migration.module.ts`
- `migration-adapters/superadmin-import-migration-import-file-storage.adapter.ts`
- `migration-constants/superadmin-import-migration-constants.ts`
- `migration-constants/superadmin-import-migration-events.constants.ts`
- `migration-controllers/superadmin-import-migration-command.controller.ts`
- `migration-controllers/superadmin-import-migration-query.controller.ts`
- `migration-domain/superadmin-import-migration-import-batch.domain.ts`
- `migration-domain/superadmin-import-migration-read-model.domain.ts`
- `migration-dto/superadmin-import-migration-batch-commit-request.dto.ts`
- `migration-dto/superadmin-import-migration-batch-list-response.dto.ts`
- `migration-dto/superadmin-import-migration-batch-rollback-request.dto.ts`
- `migration-dto/superadmin-import-migration-command-response.dto.ts`
- `migration-dto/superadmin-import-migration-error-csv-download-response.dto.ts`
- `migration-dto/superadmin-import-migration-filter.dto.ts`
- `migration-dto/superadmin-import-migration-import-overview-response.dto.ts`
- `migration-dto/superadmin-import-migration-preflight-validation-request.dto.ts`
- `migration-exceptions/superadmin-import-migration-exceptions.ts`
- `migration-jobs/superadmin-import-migration-import-execution.processor.ts`
- `migration-locales/en/superadmin-import-migration-errors.json`
- `migration-locales/en/superadmin-import-migration-messages.json`
- `migration-locales/hi/superadmin-import-migration-errors.json`
- `migration-locales/hi/superadmin-import-migration-messages.json`
- `migration-mappers/superadmin-import-migration-import-batch.mapper.ts`
- `migration-mappers/superadmin-import-migration-rag.mapper.ts`
- `migration-mappers/superadmin-import-migration-response.mapper.ts`
- `migration-migrations/.gitkeep`
- `migration-repositories/superadmin-import-migration-import-batch.entity.ts`
- `migration-repositories/superadmin-import-migration-read.repository.ts`
- `migration-repositories/superadmin-import-migration-search.repository.ts`
- `migration-repositories/superadmin-import-migration-write.repository.ts`
- `migration-services/superadmin-import-migration-authorization.service.ts`
- `migration-services/superadmin-import-migration-batch-commit.service.ts`
- `migration-services/superadmin-import-migration-batch-list-query.service.ts`
- `migration-services/superadmin-import-migration-batch-rollback.service.ts`
- `migration-services/superadmin-import-migration-error-csv-download-query.service.ts`
- `migration-services/superadmin-import-migration-execution-authorization.service.ts`
- `migration-services/superadmin-import-migration-import-overview-query.service.ts`
- `migration-services/superadmin-import-migration-orchestrator.service.ts`
- `migration-services/superadmin-import-migration-preflight-validation.service.ts`
- `migration-tests/fixtures/mock-scenarios.ts`
- `migration-tests/harness/import-migration.harness.ts`
- `migration-tests/harness/import-migration.seed.ts`
- `migration-tests/integration/superadmin-import-migration-authorization.integration.spec.ts`
- `migration-tests/integration/superadmin-import-migration-frontend-contract.integration.spec.ts`
- `migration-tests/integration/superadmin-import-migration-idempotency.integration.spec.ts`
- `migration-tests/integration/superadmin-import-migration-scope-isolation.integration.spec.ts`
- `migration-tests/unit/superadmin-import-migration-authorization.service.spec.ts`
- `migration-tests/unit/superadmin-import-migration-command-workflows.spec.ts`
- `migration-tests/unit/superadmin-import-migration-execution-authorization.service.spec.ts`
- `migration-tests/unit/superadmin-import-migration-import-execution.processor.spec.ts`
- `migration-tests/unit/superadmin-import-migration-import-file-storage.adapter.spec.ts`
- `migration-tests/unit/superadmin-import-migration-query-workflows.spec.ts`
- `migration-tests/unit/superadmin-import-migration-response.mapper.spec.ts`
- `migration-types/superadmin-import-migration-types.ts`
- `required-core-contracts.json`
- `superadmin-import-migration-collection.json`
- `superadmin-import-migration-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts

Relevant client functions: fetchImportOverview, fetchImportBatches, runPreflightValidation, commitImportBatch, rollbackImportBatch, downloadImportErrorCsv.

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
