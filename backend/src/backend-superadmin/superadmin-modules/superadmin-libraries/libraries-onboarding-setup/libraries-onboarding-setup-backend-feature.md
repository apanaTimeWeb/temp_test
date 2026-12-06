---
feature: "superadmin_libraries-onboarding-setup"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "libraries-onboarding-setup-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# libraries-onboarding-setup backend feature map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api.ts

Relevant client functions: fetchSuperadminOnboardingSetup, saveSuperadminOnboardingSetup.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `contracts/core-contracts.stub.ts`
- `libraries-onboarding-setup-backend-contract.md`
- `libraries-onboarding-setup-backend-feature.md`
- `libraries-onboarding-setup-backend-forbidden.md`
- `libraries-onboarding-setup.module.ts`
- `onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.ts`
- `onboarding-setup-constants/superadmin-libraries-onboarding-setup-events.constants.ts`
- `onboarding-setup-controllers/superadmin-libraries-onboarding-setup-command.controller.ts`
- `onboarding-setup-controllers/superadmin-libraries-onboarding-setup-query.controller.ts`
- `onboarding-setup-domain/superadmin-libraries-onboarding-setup-onboarding-state.domain.ts`
- `onboarding-setup-domain/superadmin-libraries-onboarding-setup-read-model.domain.ts`
- `onboarding-setup-dto/superadmin-libraries-onboarding-setup-command-response.dto.ts`
- `onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-save-request.dto.ts`
- `onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-state-response.dto.ts`
- `onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.ts`
- `onboarding-setup-jobs/superadmin-libraries-onboarding-setup-tenant-provisioning.processor.ts`
- `onboarding-setup-locales/en/superadmin-libraries-onboarding-setup-errors.json`
- `onboarding-setup-locales/en/superadmin-libraries-onboarding-setup-messages.json`
- `onboarding-setup-locales/hi/superadmin-libraries-onboarding-setup-errors.json`
- `onboarding-setup-locales/hi/superadmin-libraries-onboarding-setup-messages.json`
- `onboarding-setup-mappers/superadmin-libraries-onboarding-setup-onboarding-state.mapper.ts`
- `onboarding-setup-mappers/superadmin-libraries-onboarding-setup-rag.mapper.ts`
- `onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.ts`
- `onboarding-setup-migrations/.gitkeep`
- `onboarding-setup-repositories/superadmin-libraries-onboarding-setup-onboarding-state.entity.ts`
- `onboarding-setup-repositories/superadmin-libraries-onboarding-setup-read.repository.ts`
- `onboarding-setup-repositories/superadmin-libraries-onboarding-setup-write.repository.ts`
- `onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.ts`
- `onboarding-setup-services/superadmin-libraries-onboarding-setup-execution-authorization.service.ts`
- `onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.ts`
- `onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.ts`
- `onboarding-setup-services/superadmin-libraries-onboarding-setup-orchestrator.service.ts`
- `onboarding-setup-tests/fixtures/mock-scenarios.ts`
- `onboarding-setup-tests/harness/libraries-onboarding-setup.harness.ts`
- `onboarding-setup-tests/harness/libraries-onboarding-setup.seed.ts`
- `onboarding-setup-tests/integration/superadmin-libraries-onboarding-setup-authorization.integration.spec.ts`
- `onboarding-setup-tests/integration/superadmin-libraries-onboarding-setup-frontend-contract.integration.spec.ts`
- `onboarding-setup-tests/integration/superadmin-libraries-onboarding-setup-idempotency.integration.spec.ts`
- `onboarding-setup-tests/integration/superadmin-libraries-onboarding-setup-scope-isolation.integration.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-authorization.service.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-command-workflows.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-execution-authorization.service.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-query-workflows.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-response.mapper.spec.ts`
- `onboarding-setup-tests/unit/superadmin-libraries-onboarding-setup-tenant-provisioning.processor.spec.ts`
- `onboarding-setup-types/superadmin-libraries-onboarding-setup-types.ts`
- `required-core-contracts.json`
- `superadmin-libraries-onboarding-setup-collection.json`
- `superadmin-libraries-onboarding-setup-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api.ts

Relevant client functions: fetchSuperadminOnboardingSetup, saveSuperadminOnboardingSetup.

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

Owns superadmin_libraries_onboarding_setups MASTER_DB; optional FK libraries, creator FK users; draft only. Rule 67 FRONTEND_CHANGE_REQUIRED.
See phase4/implemented-phase4-schema.json and integration guide; source only, runtime not verified.


## Remaining functional Phase 1 — onboarding and authenticated profile

Source commit `8c61feb3d98f7e5d87d1732090c35cdf5605ecad`. Original frontend ZIP recovered read-only, SHA-256 9ad8462c3761465147a17ca87a25fca6ee449ffc85c43e7b72bf7d1f98d5c01d and ZIP integrity passed. Onboarding adapter GET/POST /api/v1/superadmin/libraries/onboarding-setup conflicts with its canonical feature document's BLOCKED_BY_SUPPLIED_SCOPE preview status. Internal validated creator-owned unlinked draft create/list/detail/CAS replacement implemented; price converted exactly to integer INR minor units, max 100 shifts/plans, no tenant DB, seat or fee plan provisioning. Internal replacement is not an inferred public endpoint. My Profile page and schema expect fullName/email/phone; live adapter instead expects displayName/contactEmail/timezone and first array row, while UI submit has local-only success message. Canonical shared users owner is used for self-only read and display-name revision CAS, with email/phone read-only. FRONTEND_CHANGE_REQUIRED: reconcile profile response/identity, actual save action, verified contact-change workflow and eliminate hard-coded security authority claims; no arbitrary user selection, fabricated timezone, avatar, password, MFA or device action. Both use explicit provisioned platform permissions, verified actor/session, Redis lease and durable authorized replay, audit and registered redacted metadata outbox in same transaction. No public route registration or mutual contract freeze. 142/142 isolated tests, 9 matching source/test blobs; strict modified closure compiled against temporary TypeORM shape. No actual PostgreSQL/Redis/JWT or full NestJS build. Full checkout/cumulative archive unavailable. Evidence: `backend/database-architecture/remaining-functional-completion/phase1/onboarding-profile-verification.json`. Active Libraries domain remains incomplete, Phase 1 remains active; Phase 2 not started.


## Remaining functional Phase 1 — explicit onboarding handoff and provisioning intent

Source commit `f16a500277288a3c5d89d4396bc7247e574f14d2`. Creator-owned unlinked onboarding draft is locked, revision checked, and linked to a new canonical DRAFT library through the shared owner in one transaction. A separate permissioned provisioning request locks the DRAFT library, validates revision, reserves a deterministic UUID-derived registry binding, and appends a REQUESTED attempt. It does not create, adopt, migrate, verify, or activate a database. Draft save does not start provisioning. No operational seats, shifts, or fee plans are copied across owners. Inspection is redacted, idempotency receipts are reauthorized, duplicate bindings fail closed, audit and outbox commit atomically. New LIBRARIES.PROVISIONING.CREATED event is metadata only, explicitly library-scoped with library ID equal to aggregate ID. No public endpoint or worker is registered; previous canonical frontend conflicts remain open. Strict isolated dependency closure compiled using temporary TypeORM shape, 155/155 emitted tests plus 6/6 separate legacy registry tests passed. Node strip-only failed on TypeScript parameter properties; rerun with transform-types passed. Nine source/test blobs match local tested files. No live DB/Redis/JWT, complete build, cumulative archive, or formal closure claimed. Evidence: `backend/database-architecture/remaining-functional-completion/phase1/handoff-provisioning-verification.json`. Next: complete active Libraries domain (verified configuration, provisioning worker and activation authority, API and host binding); do not proceed to unrelated domain while gates are unresolved.
