---
feature: "superadmin_security-threats"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "security-threats-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# security-threats backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_security/security_threats/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api.ts

Relevant client functions: fetchSuperadminSecurityThreats, createSuperadminSecurityThreat.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `required-core-contracts.json`
- `security-threats-backend-contract.md`
- `security-threats-backend-feature.md`
- `security-threats-backend-forbidden.md`
- `security-threats.module.ts`
- `superadmin-security-threats-collection.json`
- `superadmin-security-threats-dependencies.md`
- `threats-constants/superadmin-security-threats-constants.ts`
- `threats-constants/superadmin-security-threats-events.constants.ts`
- `threats-controllers/superadmin-security-threats-command.controller.ts`
- `threats-controllers/superadmin-security-threats-query.controller.ts`
- `threats-domain/superadmin-security-threats-read-model.domain.ts`
- `threats-domain/superadmin-security-threats-threat-record.domain.ts`
- `threats-dto/superadmin-security-threats-command-response.dto.ts`
- `threats-dto/superadmin-security-threats-filter.dto.ts`
- `threats-dto/superadmin-security-threats-threat-create-request.dto.ts`
- `threats-dto/superadmin-security-threats-threat-list-response.dto.ts`
- `threats-exceptions/superadmin-security-threats-exceptions.ts`
- `threats-locales/en/superadmin-security-threats-errors.json`
- `threats-locales/en/superadmin-security-threats-messages.json`
- `threats-locales/hi/superadmin-security-threats-errors.json`
- `threats-locales/hi/superadmin-security-threats-messages.json`
- `threats-mappers/superadmin-security-threats-rag.mapper.ts`
- `threats-mappers/superadmin-security-threats-response.mapper.ts`
- `threats-mappers/superadmin-security-threats-threat-record.mapper.ts`
- `threats-migrations/.gitkeep`
- `threats-repositories/superadmin-security-threats-read.repository.ts`
- `threats-repositories/superadmin-security-threats-search.repository.ts`
- `threats-repositories/superadmin-security-threats-threat-record.entity.ts`
- `threats-repositories/superadmin-security-threats-write.repository.ts`
- `threats-services/superadmin-security-threats-authorization.service.ts`
- `threats-services/superadmin-security-threats-threat-create.service.ts`
- `threats-services/superadmin-security-threats-threat-list-query.service.ts`
- `threats-tests/fixtures/mock-scenarios.ts`
- `threats-tests/harness/security-threats.harness.ts`
- `threats-tests/harness/security-threats.seed.ts`
- `threats-tests/integration/superadmin-security-threats-authorization.integration.spec.ts`
- `threats-tests/integration/superadmin-security-threats-frontend-contract.integration.spec.ts`
- `threats-tests/integration/superadmin-security-threats-idempotency.integration.spec.ts`
- `threats-tests/integration/superadmin-security-threats-scope-isolation.integration.spec.ts`
- `threats-tests/unit/superadmin-security-threats-authorization.service.spec.ts`
- `threats-tests/unit/superadmin-security-threats-command-workflows.spec.ts`
- `threats-tests/unit/superadmin-security-threats-query-workflows.spec.ts`
- `threats-tests/unit/superadmin-security-threats-response.mapper.spec.ts`
- `threats-types/superadmin-security-threats-types.ts`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_security/security_threats/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api.ts

Relevant client functions: fetchSuperadminSecurityThreats, createSuperadminSecurityThreat.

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

## Phase 8 conditional entity implementation
- 2483d78de573b53b8ffa84ab1a017411dd2f0881: actual TypeORM entity, owner-local migration and mock-query schema tests implemented; 10 columns, 5 CHECK constraints, one restrictive actor FK. Candidate incident record, distinct from immutable core audit and login evidence; reporting actor not a verified detector. Category/severity/status vocabulary and transitions remain unfrozen, no automatic threat claims or destructive actions.
- Not registered in active master schema, DML/TRUNCATE denied by migration trigger; host contract and full verification remain open. Three local Node mock/static tests passed for this leaf. Source/test hashes and host verification boundary: backend/database-architecture/entity-phase1/phase8/security-cohort-verification.json.
