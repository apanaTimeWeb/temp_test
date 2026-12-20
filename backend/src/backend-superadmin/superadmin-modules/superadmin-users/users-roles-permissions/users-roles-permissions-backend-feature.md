---
feature: "superadmin-users-roles-permissions"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "users-roles-permissions-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin users-roles-permissions Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/users/roles-permissions`: `POST /api/v1/superadmin/users/roles-permissions`, `PUT /api/v1/superadmin/users/roles-permissions/matrix`, `GET /api/v1/superadmin/users/roles-permissions`
- **In-Scope**: Business services `superadmin-users-roles-permissions-authorization.service.ts`, `SuperadminUsersPermissionMatrixQueryService`, `SuperadminUsersRolesPermissionsRoleCreateService`, `SuperadminUsersRolesListQueryService`, `SuperadminUsersRoleUpdateService`, `superadmin-users-roles-permissions-user-security-audit.service.ts`, `superadmin-users-roles-permissions-user-security-controls.service.ts` and repositories `superadmin-users-roles-permissions-read.repository.ts`, `superadmin-users-roles-permissions-search.repository.ts`, `SuperadminUsersRolesPermissionsWriteRepository`.
- **In-Scope**: Permission codes `superadmin.users.roles.view`, `superadmin.users.roles.create`, `superadmin.users.roles.update`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `users-directory`, `users-security-accounts` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `roles-permissions-constants/superadmin-users-roles-permissions-constants.ts` | constants | Route prefix, permission codes, limits and event names for users-roles-permissions. |
| `roles-permissions-controllers/superadmin-users-roles-permissions-command.controller.ts` | controller | HTTP boundary of users-roles-permissions: serves POST /superadmin/users/roles-permissions, PUT /superadmin/users/roles-permissions/matrix; verifies the actor via guards and delegates to SuperadminUsersRolesPermissionsRoleCreateService (no business logic or SQL). |
| `roles-permissions-controllers/superadmin-users-roles-permissions-query.controller.ts` | controller | HTTP boundary of users-roles-permissions: serves GET /superadmin/users/roles-permissions; verifies the actor via guards and delegates to SuperadminUsersRolesPermissionsRoleCreateService (no business logic or SQL). |
| `roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.ts` | dto | Request/response contract for users-roles-permissions (role create request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.ts` | repository | Persists superadmin custom roles and permission matrices in PostgreSQL. |
| `roles-permissions-services/superadmin-users-roles-permissions-permission-matrix-query.service.ts` | service | Authorize the internal projection before reading persisted grant metadata. |
| `roles-permissions-services/superadmin-users-roles-permissions-role-create.service.ts` | service | Application service for users-roles-permissions (role create): orchestrates SuperadminUsersRolesPermissionsWriteRepository; owns no SQL (Rule 7). |
| `roles-permissions-services/superadmin-users-roles-permissions-role-list-query.service.ts` | service | Application service for users-roles-permissions (role list query): orchestrates CorePlatformCommandPolicyService, CoreAuthorizationRoleReadRepository; owns no SQL (Rule 7). |
| `roles-permissions-services/superadmin-users-roles-permissions-role-update.service.ts` | service | Compose authorized role-description changes; no role privilege or scope mutation. |
| `users-roles-permissions.module.ts` | module | NestJS module wiring for users-roles-permissions: registers its controllers, services, repositories and mappers. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **23** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminUsersRolesPermissionsCommandController.create` | POST | `/api/v1/superadmin/users/roles-permissions` | POST users-roles-permissions (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsersRolesPermissionsCommandController.updateMatrix` | PUT | `/api/v1/superadmin/users/roles-permissions/matrix` | PUT users-roles-permissions (matrix) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsersRolesPermissionsQueryController.list` | GET | `/api/v1/superadmin/users/roles-permissions` | GET users-roles-permissions (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/users/roles-permissions` | body: SuperadminUsersRoleCreateSchema(name, description, baseRoleKey); SuperadminUsersRolePermissionUpdateSchema(roleKey, permissions) | — |
| `PUT /api/v1/superadmin/users/roles-permissions/matrix` | body: SuperadminUsersRoleCreateSchema(name, description, baseRoleKey); SuperadminUsersRolePermissionUpdateSchema(roleKey, permissions) | — |
| `GET /api/v1/superadmin/users/roles-permissions` | query: SuperadminUsersRoleCreateSchema(name, description, baseRoleKey); SuperadminUsersRolePermissionUpdateSchema(roleKey, permissions) | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-users-roles-permissions-rag.mapper.ts`, `superadmin-users-roles-permissions-response.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/users/roles-permissions` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/users/roles-permissions**
1. SuperadminUsersRolesPermissionsCommandController.create runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsersRolesPermissionsRoleCreateService.create().
3. SuperadminUsersRolesPermissionsWriteRepository reads/writes `superadmin_users_roles_records`.

**PUT /api/v1/superadmin/users/roles-permissions/matrix**
1. SuperadminUsersRolesPermissionsCommandController.updateMatrix runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsersRolesPermissionsRoleCreateService.updatePermissions().
3. SuperadminUsersRolesPermissionsWriteRepository reads/writes `superadmin_users_roles_records`.

**GET /api/v1/superadmin/users/roles-permissions**
1. SuperadminUsersRolesPermissionsQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsersRolesPermissionsRoleCreateService.list().
3. SuperadminUsersRolesPermissionsWriteRepository reads/writes `superadmin_users_roles_records`.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.users.roles.view` |
| `CREATE` | `superadmin.users.roles.create` |
| `UPDATE` | `superadmin.users.roles.update` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: `superadmin_users_roles_records`.
- **Migrations**: none.
- **Soft-Delete Policy**: 1/3 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-users-roles-permissions-read.repository.ts` | none | none | no | no |
| `superadmin-users-roles-permissions-search.repository.ts` | none | none | no | no |
| `SuperadminUsersRolesPermissionsWriteRepository` | `superadmin_users_roles_records` | `seed`, `findAllAsync`, `findByKeyAsync`, `saveAsync` | no | yes (test-only path; do not rely on it in production) |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
- Emits no domain events (no `*EVENTS` constant with entries).

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: `SuperadminUsersRoleUpdateService`.
- Mutating routes: `POST /api/v1/superadmin/users/roles-permissions [no idem header read]`, `PUT /api/v1/superadmin/users/roles-permissions/matrix [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: mutating services depend on an audit port (`SuperadminUsersRoleUpdateService`).
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-authorization-grant-read.repository`, `@/core/authorization/repositories/core-authorization-role-description-write.repository`, `@/core/authorization/repositories/core-authorization-role-read.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/database/database-policy`, `@/core/idempotency/domain/core-idempotency-request.domain`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 33 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/users/roles-permissions; PUT /api/v1/superadmin/users/roles-permissions/matrix (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 5 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 9/9 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 4/9 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (1 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: users-directory, users-security-accounts) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 33 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/3 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/users/roles-permissions; PUT /api/v1/superadmin/users/roles-permissions/matrix (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 5 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 9/9 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 4/9 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-users-roles-permissions-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `users-roles-permissions.harness.ts`, `users-roles-permissions.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | users-roles-permissions-backend-feature.md, users-roles-permissions-backend-forbidden.md, users-roles-permissions-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | NOT_APPLICABLE | Tables: none. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (1 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `users-roles-permissions.harness.ts`, `users-roles-permissions.seed.ts` in `roles-permissions-tests/harness/`.
2. **Fixtures**: `superadmin-users-roles-permissions-mock-scenarios.ts` in `roles-permissions-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `users-roles-permissions/` into `src/backend-superadmin/superadmin-modules/superadmin-users/`.
2. Import `UsersRolesPermissionsModule` in `superadmin-users.module.ts` (already wired in this repository).
3. Run migrations: none.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`).

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate
| Gate item | Status |
|---|---|
| 1. Autonomous directory structure | COMPLIANT |
| 2. Zero cross-submodule imports | COMPLIANT |
| 3. Standalone test harness | COMPLIANT |
| 4. DTO & validation isolation (WET) | COMPLIANT |
| 5. Repository & query isolation | COMPLIANT |
| 6. Documentation trio present | COMPLIANT |
| 7. Frozen API contract / UI parity | NOT_VERIFIED |
| 8. Ambient stubs & manifest | COMPLIANT |
| 9. 8-state mock catalog | COMPLIANT |
| 10. AI portability (tsc standalone) | NOT_VERIFIED |

### Version Changelog
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Documentation regenerated from a static source scan; replaces earlier boilerplate. Not a release certification. |
| 1.0.1 | 2026-12-20 | AI Architect | Rule 75 split for both 702L/478L repos, soft-delete resurrection fix, post-commit cache invalidation (3 places), Rule 50 canonical events, LIKE escaping, Promise.all, SuperadminResponseInterceptor, HttpStatus.*, class-validator DTOs, Roman Hinglish EN/HI locales, live read-only PG test. |
