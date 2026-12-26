---
feature: "admin-members-plans"
owner_role: "admin"
domain: "admin-members"
module_version: "1.3.0"
api_contract_source: "members-plans-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin members-plans Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP route(s), 1 service file(s), 3 repository file(s), 1 entity file(s) (`BE_SRC=17`) under `admin-members/members-plans`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `members-plans.module.ts` | `module` |
| `plans-constants/admin-members-plans-events.constants.ts` | `constants` |
| `plans-constants/admin-members-plans.constants.ts` | `constants` |
| `plans-controllers/admin-members-plans-command.controller.ts` | `controller` |
| `plans-controllers/admin-members-plans-query.controller.ts` | `controller` |
| `plans-domain/admin-members-plans.domain.ts` | `domain` |
| `plans-dto/admin-members-plans-pricing-rules.dto.ts` | `dto` |
| `plans-dto/admin-members-plans.dto.ts` | `dto` |
| `plans-exceptions/admin-members-plans.exceptions.ts` | `exceptions` |
| `plans-mappers/admin-members-plans-rag.mapper.ts` | `mapper` |
| `plans-mappers/admin-members-plans.mapper.ts` | `mapper` |
| `plans-repositories/admin-members-plans-plan.entity.ts` | `entity` |
| `plans-repositories/admin-members-plans-read.repository.ts` | `repository` |
| `plans-repositories/admin-members-plans-write.repository.ts` | `repository` |
| `plans-repositories/admin-members-plans.repository.ts` | `repository` |
| `plans-services/admin-members-plans.service.ts` | `service` |
| `plans-types/admin-members-plans.types.ts` | `types` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-members-plans-command.controller` | PUT | `/api/v1/admin/members/plans/pricing-rules` | `upsertPricingRules` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-command.controller` | POST | `/api/v1/admin/members/plans` | `createPlan` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-command.controller` | PATCH | `/api/v1/admin/members/plans/:id` | `updatePlan` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-command.controller` | DELETE | `/api/v1/admin/members/plans/:id` | `deletePlan` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-query.controller` | GET | `/api/v1/admin/members/plans` | `listPlans` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-query.controller` | GET | `/api/v1/admin/members/plans/kpis` | `getKpis` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-plans-query.controller` | GET | `/api/v1/admin/members/plans/pricing-rules` | `getPricingRules` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `members-plans-backend-contract.md`.
- DTOs: `admin-members-plans-pricing-rules.dto.ts`, `admin-members-plans.dto.ts`.
- Mappers: `admin-members-plans-rag.mapper.ts`, `admin-members-plans.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_members/members_plans` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **PUT `/api/v1/admin/members/plans/pricing-rules`**: Guards -> `upsertPricingRules` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/members/plans`**: Guards -> `createPlan` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/members/plans/:id`**: Guards -> `updatePlan` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/members/plans/:id`**: Guards -> `deletePlan` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/plans`**: Guards -> `listPlans` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/plans/kpis`**: Guards -> `getKpis` -> local service -> concern-split repository -> PostgreSQL -> `ApiSuccess`.
- **GET `/api/v1/admin/members/plans/pricing-rules`**: Guards -> `getPricingRules` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-members-plans-plan.entity.ts` -> `public.admin_membership_plans`.
- Migrations: `1796500000019-AdminMembersPlans-CreateTable.ts`, `1796500000031-AdminMembersPlans-CreatePricingRulesTable.ts`, `1796500000036-AdminMembersPlans-PartialUniqueActiveName.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-members-plans-read.repository.ts`, `admin-members-plans-write.repository.ts`, `admin-members-plans.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `members-plans`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:175-178`): `ADMIN.MEMBERS_PLANS.CREATED`, `ADMIN.MEMBERS_PLANS.UPDATED`, `ADMIN.MEMBERS_PLANS.DELETED`, `ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales: `6` error keys, `7` message keys (Devanagari HI, 1:1 parity verified incl. `ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED`).

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`AdminJwtAuthGuard`, `AdminRolesGuard`, `AdminIdempotencyInterceptor`, `normalize-pg-rows`, `pagination.utils`, `api-response.types`, `base-tenant.entity`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 7 HTTP routes under `/api/v1/admin/members/plans`: `GET /`, `GET /kpis`, `GET /pricing-rules`, `PUT /pricing-rules`, `POST /`, `PATCH /:id`, `DELETE /:id`.
- **Owned Tables**: `public.admin_membership_plans`, `public.admin_library_pricing_rules`.
- **Authorized Same-DB Read Joins / Writes**: `public.admin_members` (active subscriber count read), `public.audit_logs`, `public.outbox_events`.
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Added `assertActor` (`401`) on all 4 mutations (`PUT /pricing-rules`, `POST /`, `PATCH /:id`, `DELETE /:id`).
- Wrapped all 4 mutations in `ds.transaction` with `FOR UPDATE OF p` on update/delete and committed `public.audit_logs` + Rule 50 `public.outbox_events` (`ADMIN.MEMBERS_PLANS.{CREATED,UPDATED,DELETED,PRICING_RULES_UPDATED}`).
- Added explicit PG enum casts (`::public.admin_membership_plans_status_enum`, `::public.admin_members_status_enum`), qualified `p.` aliases, `ESCAPE '\\'` on `ILIKE`, and `, p.id DESC` tie-breaker.
- Split `dto.ts` (`222L > 150L`) into `admin-members-plans.dto.ts` + `admin-members-plans-pricing-rules.dto.ts`; split `repository.ts` (`213L > 200L`) into `read`/`write`/`facade` + `plans-types/`.
- **Unit 23 Fixes (v1.3.0, 2026-12-20)**: Added `ParseUUIDPipe` on `PATCH :id` and `DELETE :id`, extracted `ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY` and `ADMIN_MEMBERS_PLANS_EVENT_SCHEMA_VERSION` constants (`$6::int` in `insertPlanOutboxEvent`).
- **Unit 23 Re-Audit Fixes (2026-12-26)**: Added missing `ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED` key to EN/HI `admin-members-plans-messages.json`, switched `getPricingRules` catch to `mapPgError(err, 'read')`, synced docs to `7` routes + `CoreFeatureEntitlementGuard` + `event-registry.constants.ts:175-178` + Devanagari HI (`6/7`) + `BE_SRC=17`.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-members-plans.spec.ts`.
- Fixtures (8-state catalog): `admin-members-plans-8states.fixture.ts`, `admin-members-plans-mock-scenarios.ts`.
- Harness: `admin-members-plans.harness.ts`, `members-plans.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `members-plans/` under `src/backend-admin/admin-modules/admin-members/`.
2. Wire inside `admin-members.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 23 audit fixes: `ParseUUIDPipe` on `PATCH :id` & `DELETE :id`, currency & outbox schema-version constants (`$6::int`). |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
