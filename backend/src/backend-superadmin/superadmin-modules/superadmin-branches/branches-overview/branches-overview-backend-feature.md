---
feature: "superadmin_branches-overview"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "branches-overview-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# branches-overview backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_branches/branches_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts

Relevant client functions: fetchSuperadminBranchesDirectory, createSuperadminBranchDirectory, updateSuperadminBranchDirectory, fetchSuperadminLibrariesForBranches, mapBranchDirectoryRowToRecord, fetchSuperadminBranchesApi, createSuperadminBranchApi, updateSuperadminBranchStatusApi, transferSuperadminBranchManagerApi.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `branches-overview-backend-contract.md`
- `branches-overview-backend-feature.md`
- `branches-overview-backend-forbidden.md`
- `branches-overview.module.ts`
- `contracts/core-contracts.stub.ts`
- `overview-constants/superadmin-branches-overview-constants.ts`
- `overview-constants/superadmin-branches-overview-events.constants.ts`
- `overview-controllers/superadmin-branches-overview-command.controller.ts`
- `overview-controllers/superadmin-branches-overview-query.controller.ts`
- `overview-domain/superadmin-branches-overview-read-model.domain.ts`
- `overview-dto/superadmin-branches-overview-activity-report-request.dto.ts`
- `overview-dto/superadmin-branches-overview-admin-change-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-activate-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-close-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-create-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-deactivate-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-detail-response.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-directory-response.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-export-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-report-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-restore-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-status-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-suspend-request.dto.ts`
- `overview-dto/superadmin-branches-overview-branch-update-request.dto.ts`
- `overview-dto/superadmin-branches-overview-close-safety-request.dto.ts`
- `overview-dto/superadmin-branches-overview-command-response.dto.ts`
- `overview-dto/superadmin-branches-overview-filter.dto.ts`
- `overview-dto/superadmin-branches-overview-library-lookup-response.dto.ts`
- `overview-dto/superadmin-branches-overview-manager-transfer-request.dto.ts`
- `overview-dto/superadmin-branches-overview-plan-change-request.dto.ts`
- `overview-exceptions/superadmin-branches-overview-exceptions.ts`
- `overview-locales/en/superadmin-branches-overview-errors.json`
- `overview-locales/en/superadmin-branches-overview-messages.json`
- `overview-locales/hi/superadmin-branches-overview-errors.json`
- `overview-locales/hi/superadmin-branches-overview-messages.json`
- `overview-mappers/superadmin-branches-overview-rag.mapper.ts`
- `overview-mappers/superadmin-branches-overview-response.mapper.ts`
- `overview-repositories/superadmin-branches-overview-read.repository.ts`
- `overview-repositories/superadmin-branches-overview-search.repository.ts`
- `overview-services/superadmin-branches-overview-activity-report.service.ts`
- `overview-services/superadmin-branches-overview-admin-change.service.ts`
- `overview-services/superadmin-branches-overview-authorization.service.ts`
- `overview-services/superadmin-branches-overview-branch-activate.service.ts`
- `overview-services/superadmin-branches-overview-branch-close.service.ts`
- `overview-services/superadmin-branches-overview-branch-create.service.ts`
- `overview-services/superadmin-branches-overview-branch-deactivate.service.ts`
- `overview-services/superadmin-branches-overview-branch-detail-query.service.ts`
- `overview-services/superadmin-branches-overview-branch-directory-query.service.ts`
- `overview-services/superadmin-branches-overview-branch-export.service.ts`
- `overview-services/superadmin-branches-overview-branch-report.service.ts`
- `overview-services/superadmin-branches-overview-branch-restore.service.ts`
- `overview-services/superadmin-branches-overview-branch-status.service.ts`
- `overview-services/superadmin-branches-overview-branch-suspend.service.ts`
- `overview-services/superadmin-branches-overview-branch-update.service.ts`
- `overview-services/superadmin-branches-overview-close-safety.service.ts`
- `overview-services/superadmin-branches-overview-library-lookup-query.service.ts`
- `overview-services/superadmin-branches-overview-manager-transfer.service.ts`
- `overview-services/superadmin-branches-overview-orchestrator.service.ts`
- `overview-services/superadmin-branches-overview-plan-change.service.ts`
- `overview-tests/fixtures/mock-scenarios.ts`
- `overview-tests/harness/branches-overview.harness.ts`
- `overview-tests/harness/branches-overview.seed.ts`
- `overview-tests/integration/superadmin-branches-overview-authorization.integration.spec.ts`
- `overview-tests/integration/superadmin-branches-overview-frontend-contract.integration.spec.ts`
- `overview-tests/integration/superadmin-branches-overview-idempotency.integration.spec.ts`
- `overview-tests/integration/superadmin-branches-overview-scope-isolation.integration.spec.ts`
- `overview-tests/unit/superadmin-branches-overview-authorization.service.spec.ts`
- `overview-tests/unit/superadmin-branches-overview-command-workflows.spec.ts`
- `overview-tests/unit/superadmin-branches-overview-query-workflows.spec.ts`
- `overview-tests/unit/superadmin-branches-overview-response.mapper.spec.ts`
- `overview-types/superadmin-branches-overview-owner-command-port.type.ts`
- `overview-types/superadmin-branches-overview-types.ts`
- `required-core-contracts.json`
- `superadmin-branches-overview-collection.json`
- `superadmin-branches-overview-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_branches/branches_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts

Relevant client functions: fetchSuperadminBranchesDirectory, createSuperadminBranchDirectory, updateSuperadminBranchDirectory, fetchSuperadminLibrariesForBranches, mapBranchDirectoryRowToRecord, fetchSuperadminBranchesApi, createSuperadminBranchApi, updateSuperadminBranchStatusApi, transferSuperadminBranchManagerApi.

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


### Phase 4 persistence decision

Sole approved greenfield owner of branches and branch_manager_assignments TENANT_DB; composite FK, indexed logical UUIDs to master, Admin/Manager consumers. Rule 67 FRONTEND_CHANGE_REQUIRED.
See phase4/implemented-phase4-schema.json and integration guide; source only, runtime not verified.
