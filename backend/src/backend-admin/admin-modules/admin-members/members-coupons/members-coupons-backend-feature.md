---
feature: "admin-members-coupons"
owner_role: "admin"
domain: "admin-members"
module_version: "1.3.0"
api_contract_source: "members-coupons-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin members-coupons Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP route(s), 1 service file(s), 3 repository file(s), 1 entity file(s) (`BE_SRC=15` non-test/non-migration/non-contract `.ts` files) under `admin-members/members-coupons`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), feature entitlement gating (`CoreFeatureEntitlementGuard` + `@RequireFeature('admin:members-coupons')`), durable idempotency interceptor (`IdempotencyInterceptor`), and response envelope (`ApiSuccess`) are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `coupons-constants/admin-members-coupons.constants.ts` | `constants` |
| `coupons-controllers/admin-members-coupons-command.controller.ts` | `controller` |
| `coupons-controllers/admin-members-coupons-query.controller.ts` | `controller` |
| `coupons-domain/admin-members-coupons.domain.ts` | `domain` |
| `coupons-dto/admin-members-coupons.dto.ts` | `dto` |
| `coupons-exceptions/admin-members-coupons.exceptions.ts` | `exceptions` |
| `coupons-mappers/admin-members-coupons-rag.mapper.ts` | `mapper` |
| `coupons-mappers/admin-members-coupons.mapper.ts` | `mapper` |
| `coupons-repositories/admin-members-coupons-coupon.entity.ts` | `entity` |
| `coupons-repositories/admin-members-coupons-read.repository.ts` | `repository` |
| `coupons-repositories/admin-members-coupons-write.repository.ts` | `repository` |
| `coupons-repositories/admin-members-coupons.repository.ts` | `repository` |
| `coupons-services/admin-members-coupons.service.ts` | `service` |
| `coupons-types/admin-members-coupons.types.ts` | `types` |
| `members-coupons.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-members-coupons-command.controller` | POST | `/api/v1/admin/members/coupons` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-coupons-command.controller` | PATCH | `/api/v1/admin/members/coupons/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-coupons-command.controller` | DELETE | `/api/v1/admin/members/coupons/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-coupons-query.controller` | GET | `/api/v1/admin/members/coupons` | `listCoupons` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-coupons-query.controller` | GET | `/api/v1/admin/members/coupons/kpis` | `getKpis` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `members-coupons-backend-contract.md`.
- DTOs: `admin-members-coupons.dto.ts`.
- Mappers: `admin-members-coupons-rag.mapper.ts`, `admin-members-coupons.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_members/members_coupons` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/members/coupons`**: Guards -> `admin-members-coupons-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/members/coupons/:id`**: Guards -> `admin-members-coupons-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/members/coupons/:id`**: Guards -> `admin-members-coupons-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/coupons`**: Guards -> `admin-members-coupons-query.controller.listCoupons` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess` (or `?format=rag`).
- **GET `/api/v1/admin/members/coupons/kpis`**: Guards -> `admin-members-coupons-query.controller.getKpis` (`resolveAuthorizedBranchId`) -> local service -> tenant-tz `FILTER` KPI query -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-members-coupons-coupon.entity.ts` -> `public.admin_coupons`.
- Migrations: `1796500000016-AdminMembersCoupons-CreateTable.ts`, `1796500000034-AdminMembersCoupons-PartialUniqueActiveCode.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-members-coupons-read.repository.ts`, `admin-members-coupons-write.repository.ts`, `admin-members-coupons.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `members-coupons`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:243-245`): `MEMBER.COUPON.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.COUPON.DELETED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (Devanagari HI): `6` error keys, `5` message keys (incl. `ADMIN.MEMBERS_COUPONS_KPIS_RETRIEVED`).
- `mapPgError` emits PII-free NestJS `Logger` line `MEMBERS_COUPONS_DB_ERROR name=<errName> pgCode=<code|none>`.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `RequireFeature`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **5 Routes** under `/api/v1/admin/members/coupons` (`POST /`, `PATCH /:id`, `DELETE /:id`, `GET /`, `GET /kpis`).
- **Guards**: `JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-coupons')`, `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`).
- **Owned Table**: `public.admin_coupons` (`admin_coupons_discount_type_enum`, `admin_coupons_status_enum`, partial unique index `UQ_adm_coupons_gym_code_active` on `(library_id, lower((code)::text)) WHERE deleted_at IS NULL`).
- **Related Tables**: `public.audit_logs`, `public.outbox_events` (`MEMBER.COUPON.*` v1), read-only `public.libraries`/`public.branches` for tenant TZ and branch name scoping.
- **Applied Migrations (untouched, Rule 24)**: `1796500000016-AdminMembersCoupons-CreateTable.ts`, `1796500000034-AdminMembersCoupons-PartialUniqueActiveCode.ts`.
- All 3 mutations require `Idempotency-Key` and verified JWT `actorId` (`401`), committing `audit_logs` and Rule 50 `outbox_events` in the same transaction.
- `updateCoupon` and `deleteCoupon` lock rows with `FOR UPDATE`; `maxUses < usedCount` is rejected with `400`.
- Explicit enum casts, `valid_until::text AS valid_until` preventing live PG IST `-1 day` shift, `ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE`-aware `todayIso` checks, `int4` bounds (`2147483647`), `ESCAPE '\\'` on both filters, and `, id DESC` tie-breaker.
- **Unit 20 Fixes (2026-12-26)**: Cast `valid_until::text AS valid_until` in read/write repos, replaced UTC `toISOString().slice(0,10)` checks with `ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE` + `formatCouponDateOnly`, added PII-free `MEMBERS_COUPONS_DB_ERROR` logger, redacted snake_case `library_id`/`tenant_id`/`branch_id`/`branch_name` in RAG mapper, added `ADMIN.MEMBERS_COUPONS_KPIS_RETRIEVED` to EN/HI messages, synced 5 routes and locale counts in docs.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-members-coupons.spec.ts`.
- Fixtures (8-state catalog): `admin-members-coupons-8states.fixture.ts`, `admin-members-coupons-mock-scenarios.ts`.
- Harness: `admin-members-coupons.harness.ts`, `members-coupons.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `members-coupons/` under `src/backend-admin/admin-modules/admin-members/`.
2. Wire inside `admin-members.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 20 audit fixes: `ParseUUIDPipe` on `PATCH :id` & `DELETE :id`, currency & outbox schema-version constants (`$6::int`), removed stray empty `@nestjs/common` import. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
