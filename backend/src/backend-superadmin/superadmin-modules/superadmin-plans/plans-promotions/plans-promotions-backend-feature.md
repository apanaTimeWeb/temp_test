---
feature: "superadmin_plans-promotions"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "plans-promotions-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# plans-promotions backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_plans/plans_promotions/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api.ts

Relevant client functions: fetchSuperadminPlansPromotions, createSuperadminPlanPromotion, updateSuperadminPlanPromotion.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `plans-promotions-backend-contract.md`
- `plans-promotions-backend-feature.md`
- `plans-promotions-backend-forbidden.md`
- `plans-promotions.module.ts`
- `promotions-constants/superadmin-plans-promotions-constants.ts`
- `promotions-constants/superadmin-plans-promotions-events.constants.ts`
- `promotions-controllers/superadmin-plans-promotions-command.controller.ts`
- `promotions-controllers/superadmin-plans-promotions-query.controller.ts`
- `promotions-domain/superadmin-plans-promotions-promotion.domain.ts`
- `promotions-domain/superadmin-plans-promotions-read-model.domain.ts`
- `promotions-dto/superadmin-plans-promotions-command-response.dto.ts`
- `promotions-dto/superadmin-plans-promotions-filter.dto.ts`
- `promotions-dto/superadmin-plans-promotions-promotion-create-request.dto.ts`
- `promotions-dto/superadmin-plans-promotions-promotion-list-response.dto.ts`
- `promotions-dto/superadmin-plans-promotions-promotion-update-request.dto.ts`
- `promotions-exceptions/superadmin-plans-promotions-exceptions.ts`
- `promotions-locales/en/superadmin-plans-promotions-errors.json`
- `promotions-locales/en/superadmin-plans-promotions-messages.json`
- `promotions-locales/hi/superadmin-plans-promotions-errors.json`
- `promotions-locales/hi/superadmin-plans-promotions-messages.json`
- `promotions-mappers/superadmin-plans-promotions-promotion.mapper.ts`
- `promotions-mappers/superadmin-plans-promotions-rag.mapper.ts`
- `promotions-mappers/superadmin-plans-promotions-response.mapper.ts`
- `promotions-migrations/.gitkeep`
- `promotions-repositories/superadmin-plans-promotions-promotion.entity.ts`
- `promotions-repositories/superadmin-plans-promotions-read.repository.ts`
- `promotions-repositories/superadmin-plans-promotions-search.repository.ts`
- `promotions-repositories/superadmin-plans-promotions-write.repository.ts`
- `promotions-services/superadmin-plans-promotions-authorization.service.ts`
- `promotions-services/superadmin-plans-promotions-promotion-create.service.ts`
- `promotions-services/superadmin-plans-promotions-promotion-list-query.service.ts`
- `promotions-services/superadmin-plans-promotions-promotion-update.service.ts`
- `promotions-tests/fixtures/mock-scenarios.ts`
- `promotions-tests/harness/plans-promotions.harness.ts`
- `promotions-tests/harness/plans-promotions.seed.ts`
- `promotions-tests/integration/superadmin-plans-promotions-authorization.integration.spec.ts`
- `promotions-tests/integration/superadmin-plans-promotions-frontend-contract.integration.spec.ts`
- `promotions-tests/integration/superadmin-plans-promotions-idempotency.integration.spec.ts`
- `promotions-tests/integration/superadmin-plans-promotions-scope-isolation.integration.spec.ts`
- `promotions-tests/unit/superadmin-plans-promotions-authorization.service.spec.ts`
- `promotions-tests/unit/superadmin-plans-promotions-command-workflows.spec.ts`
- `promotions-tests/unit/superadmin-plans-promotions-query-workflows.spec.ts`
- `promotions-tests/unit/superadmin-plans-promotions-response.mapper.spec.ts`
- `promotions-types/superadmin-plans-promotions-types.ts`
- `required-core-contracts.json`
- `superadmin-plans-promotions-collection.json`
- `superadmin-plans-promotions-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_plans/plans_promotions/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api.ts

Relevant client functions: fetchSuperadminPlansPromotions, createSuperadminPlanPromotion, updateSuperadminPlanPromotion.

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
