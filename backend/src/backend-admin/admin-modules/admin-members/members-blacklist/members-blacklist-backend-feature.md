---
feature: "admin-members-blacklist"
owner_role: "admin"
domain: "admin-members"
module_version: "1.4.0"
api_contract_source: "members-blacklist-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin members-blacklist Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP route(s), 1 service file(s), 3 repository file(s), 1 entity file(s) under `admin-members/members-blacklist`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `blacklist-constants/admin-members-blacklist.constants.ts` | `constants` |
| `blacklist-controllers/admin-members-blacklist-command.controller.ts` | `controller` |
| `blacklist-controllers/admin-members-blacklist-query.controller.ts` | `controller` |
| `blacklist-domain/admin-members-blacklist.domain.ts` | `domain` |
| `blacklist-dto/admin-members-blacklist.dto.ts` | `dto` |
| `blacklist-exceptions/admin-members-blacklist.exceptions.ts` | `exceptions` |
| `blacklist-mappers/admin-members-blacklist-rag.mapper.ts` | `mapper` |
| `blacklist-mappers/admin-members-blacklist.mapper.ts` | `mapper` |
| `blacklist-repositories/admin-members-blacklist-entry.entity.ts` | `entity` |
| `blacklist-repositories/admin-members-blacklist-read.repository.ts` | `repository` |
| `blacklist-repositories/admin-members-blacklist-write.repository.ts` | `repository` |
| `blacklist-repositories/admin-members-blacklist.repository.ts` | `repository` |
| `blacklist-services/admin-members-blacklist.service.ts` | `service` |
| `blacklist-types/admin-members-blacklist.types.ts` | `types` |
| `members-blacklist.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-members-blacklist-command.controller` | POST | `/api/v1/admin/members/blacklist` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-blacklist')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-members-blacklist-command.controller` | PATCH | `/api/v1/admin/members/blacklist/:id/revoke` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-blacklist')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-members-blacklist-query.controller` | GET | `/api/v1/admin/members/blacklist` | `HttpCode` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-blacklist')`, `ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `members-blacklist-backend-contract.md`.
- DTOs: `admin-members-blacklist.dto.ts`.
- Mappers: `admin-members-blacklist-rag.mapper.ts`, `admin-members-blacklist.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_members/members_blacklist` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/members/blacklist`**: Guards -> `admin-members-blacklist-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/members/blacklist/:id/revoke`**: Guards -> `admin-members-blacklist-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/blacklist`**: Guards -> `admin-members-blacklist-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-blacklist')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-members-blacklist-entry.entity.ts` -> `public.admin_blacklist_entries`.
- Migrations: `1796500000015-AdminMembersBlacklist-CreateTable.ts`, `1796500000033-AdminMembersBlacklist-AddPardonColumns.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-members-blacklist-read.repository.ts`, `admin-members-blacklist-write.repository.ts`, `admin-members-blacklist.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `members-blacklist`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:168-170`): `ADMIN.MEMBERS_BLACKLIST.BLACKLISTED`, `ADMIN.MEMBERS_BLACKLIST.REVOKED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (HI in Devanagari): `6` error keys, `3` message keys.
- Unexpected DB/ORM errors emit PII-free NestJS `Logger` line `BLACKLIST_DB_ERROR name=<errName> pgCode=<code|none>`.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) including `incidentNotes`/`incident_notes`, `incidentLocation`/`incident_location`, `firRefNo`/`fir_ref_no`, `studentName`/`student_name`, `blacklistedBy`/`blacklisted_by`, `pardonedBy`/`pardoned_by`, `branchName`/`branch_name`, `previousSeat`/`previous_seat` while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **3 Routes** under `/api/v1/admin/members/blacklist` (`POST /`, `PATCH /:id/revoke`, `GET /`).
- **Guards**: `JwtAuthGuard`, `RolesGuard` (`AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`).
- **Owned Table**: `public.admin_blacklist_entries` (4 PG enums: `category`, `ban_scope`, `ban_duration`, `status`).
- **Related Tables**: `public.admin_members` (member lookup & status sync), `public.branches`, `public.libraries` (tz), `public.audit_logs`, `public.outbox_events` (`ADMIN.MEMBERS_BLACKLIST.BLACKLISTED`, `ADMIN.MEMBERS_BLACKLIST.REVOKED`).
- **Applied Migrations (untouched, Rule 24)**: `1796500000015-AdminMembersBlacklist-CreateTable.ts`, `1796500000033-AdminMembersBlacklist-AddPardonColumns.ts`.
- Fixed broken JS template escape `'\D'` -> `'\\D'` in `REGEXP_REPLACE` phone matching.
- Fixed unqualified `RETURNING` subqueries and added `b.library_id = bl.library_id`.
- Added explicit casts for all 4 blacklist enums + `admin_members_status_enum`; normalized legacy DTO values `DISCIPLINE` & `TEMPORARY`.
- **Unit 19 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on `PATCH :id/revoke`, added `ADMIN_MEMBERS_BLACKLIST_EVENT_SCHEMA_VERSION = 1` bound as `$6::int` in `insertBlacklistOutboxEvent`, removed stray empty `@nestjs/common` import in `write.repository.ts`, added `'studentName'` to RAG `PII_KEYS` and removed `studentName` fallback from RAG `title`. Cross-module seat/locker release uses `admin_members` update + outbox event (zero direct cross-module table writes per Rule 0A.2).

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-members-blacklist.spec.ts`.
- Fixtures (8-state catalog): `admin-members-blacklist-8states.fixture.ts`, `admin-members-blacklist-mock-scenarios.ts`.
- Harness: `admin-members-blacklist.harness.ts`, `members-blacklist.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `members-blacklist/` under `src/backend-admin/admin-modules/admin-members/`.
2. Wire inside `admin-members.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 19 audit fixes: `ParseUUIDPipe` on `PATCH :id/revoke`, outbox schema-version constant bound as `$6::int`, removed stray empty `@nestjs/common` import, redacted `studentName` in RAG `PII_KEYS` and `title`. |
| 1.4.0 | 2026-12-25 | Wave8 Worker A | Synced `CoreFeatureEntitlementGuard` / `@RequireFeature('admin:members-blacklist')`, actor `display_name` resolution note, and removed stale `zero Devanagari` locale claim. |
| 1.5.0 | 2026-12-26 | Antigravity | Unit 19 deep audit fixes: redacted `incidentNotes`/`incident_notes`, `incidentLocation`/`incident_location`, `fir_ref_no`, `student_name`, `blacklisted_by`, `pardoned_by`, `branchName`/`branch_name`, `previousSeat`/`previous_seat` in RAG mapper; moved 3 raw SQL queries (`public.users` + `admin_members` audit snapshot) from `service.ts` to `read.repository.ts`/`repository.ts`; added PII-free NestJS `Logger` (`BLACKLIST_DB_ERROR`); cast all 4 date columns `::text` in read/write repos; synced contract/feature docs (`event-registry:168-170`, `deposit.helper.ts`, Devanagari HI `6/3`). |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
