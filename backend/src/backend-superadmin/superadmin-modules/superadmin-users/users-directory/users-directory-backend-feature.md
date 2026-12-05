---
feature: "superadmin_users-directory"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "users-directory-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# users-directory backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_users/users_directory/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api.ts

Relevant client functions: fetchSuperadminUsersDirectory, createSuperadminUserDirectory, updateSuperadminUserDirectory.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `directory-constants/superadmin-users-directory-constants.ts`
- `directory-constants/superadmin-users-directory-events.constants.ts`
- `directory-controllers/superadmin-users-directory-command.controller.ts`
- `directory-controllers/superadmin-users-directory-query.controller.ts`
- `directory-domain/superadmin-users-directory-read-model.domain.ts`
- `directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.ts`
- `directory-dto/superadmin-users-directory-command-response.dto.ts`
- `directory-dto/superadmin-users-directory-filter.dto.ts`
- `directory-dto/superadmin-users-directory-user-create-request.dto.ts`
- `directory-dto/superadmin-users-directory-user-detail-response.dto.ts`
- `directory-dto/superadmin-users-directory-user-directory-response.dto.ts`
- `directory-dto/superadmin-users-directory-user-update-request.dto.ts`
- `directory-exceptions/superadmin-users-directory-exceptions.ts`
- `directory-locales/en/superadmin-users-directory-errors.json`
- `directory-locales/en/superadmin-users-directory-messages.json`
- `directory-locales/hi/superadmin-users-directory-errors.json`
- `directory-locales/hi/superadmin-users-directory-messages.json`
- `directory-mappers/superadmin-users-directory-rag.mapper.ts`
- `directory-mappers/superadmin-users-directory-response.mapper.ts`
- `directory-repositories/superadmin-users-directory-read.repository.ts`
- `directory-repositories/superadmin-users-directory-search.repository.ts`
- `directory-services/superadmin-users-directory-authorization.service.ts`
- `directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.ts`
- `directory-services/superadmin-users-directory-user-create.service.ts`
- `directory-services/superadmin-users-directory-user-detail-query.service.ts`
- `directory-services/superadmin-users-directory-user-directory-query.service.ts`
- `directory-services/superadmin-users-directory-user-update.service.ts`
- `directory-tests/fixtures/mock-scenarios.ts`
- `directory-tests/harness/users-directory.harness.ts`
- `directory-tests/harness/users-directory.seed.ts`
- `directory-tests/integration/superadmin-users-directory-authorization.integration.spec.ts`
- `directory-tests/integration/superadmin-users-directory-frontend-contract.integration.spec.ts`
- `directory-tests/integration/superadmin-users-directory-idempotency.integration.spec.ts`
- `directory-tests/integration/superadmin-users-directory-scope-isolation.integration.spec.ts`
- `directory-tests/unit/superadmin-users-directory-authorization.service.spec.ts`
- `directory-tests/unit/superadmin-users-directory-command-workflows.spec.ts`
- `directory-tests/unit/superadmin-users-directory-query-workflows.spec.ts`
- `directory-tests/unit/superadmin-users-directory-response.mapper.spec.ts`
- `directory-types/superadmin-users-directory-owner-command-port.type.ts`
- `directory-types/superadmin-users-directory-types.ts`
- `required-core-contracts.json`
- `superadmin-users-directory-collection.json`
- `superadmin-users-directory-dependencies.md`
- `users-directory-backend-contract.md`
- `users-directory-backend-feature.md`
- `users-directory-backend-forbidden.md`
- `users-directory.module.ts`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_users/users_directory/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api.ts

Relevant client functions: fetchSuperadminUsersDirectory, createSuperadminUserDirectory, updateSuperadminUserDirectory.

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
