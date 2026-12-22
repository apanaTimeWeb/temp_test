---
feature: "manager-members-enquiries"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-enquiries-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager members-enquiries Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP routes under `/api/v1/manager/members/enquiries` (`GET /`, `GET /branch-context`, `GET /:id`, `POST /`, `POST /:id/follow-ups`, `PATCH /:id/status`, `POST /bulk-delete`, `DELETE /:id`).
- **In-Scope**: `ManagerMembersEnquiriesService`, `ManagerMembersEnquiriesRepositoryBase`, `ManagerMembersEnquiriesRepository`, `recordEnquiryAuditAndOutbox`, guard helper, DTOs, mappers, exceptions, EN/HI Roman Hinglish locales, unit & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud` hardening), `IdempotencyInterceptor` (inline DDL / RAM `Map` / `DELETE` handling), `outbox_events` relay worker, and CI security scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `members-enquiries.module.ts` | module | NestJS module registration |
| `enquiries-constants/manager-members-enquiries.constants.ts` | constants | Statuses, limits, registered events, dotted keys |
| `enquiries-types/manager-members-enquiries.types.ts` | types | Actor, filter, SQL row, write input interfaces |
| `enquiries-domain/manager-members-enquiries.domain.ts` | domain | Domain interfaces |
| `enquiries-dto/manager-members-enquiries.dto.ts` | dto | Sanitized `class-validator` DTOs aligned with PG widths |
| `enquiries-exceptions/manager-members-enquiries.exceptions.ts` | exception | Typed `400`/`403`/`404`/`500`/`503` exceptions |
| `enquiries-mappers/manager-members-enquiries.mapper.ts` | mapper | Pure SQL-to-domain mapper |
| `enquiries-mappers/manager-members-enquiries-rag.mapper.ts` | mapper | Envelope-preserving PII-stripped RAG projection |
| `enquiries-services/manager-members-enquiries-guard.helper.ts` | helper | UUID/DB/branch/status/date/text guards & error wrapper |
| `enquiries-services/manager-members-enquiries.service.ts` | service | Orchestration, tenant `businessDate`, pagination meta |
| `enquiries-repositories/manager-members-enquiries-audit.helper.ts` | helper | SQL projections, `audit_logs`, registered outbox |
| `enquiries-repositories/manager-members-enquiries-base.repository.ts` | repository | Parameterized read SQL, branch checks, tenant date |
| `enquiries-repositories/manager-members-enquiries.repository.ts` | repository | Transactional writes, `FOR UPDATE`, `revision + 1` |
| `enquiries-controllers/manager-members-enquiries-query.controller.ts` | controller | 3 GET routes with actor scope & Swagger |
| `enquiries-controllers/manager-members-enquiries-command.controller.ts` | controller | 5 mutating routes with idempotency & Swagger |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards & Roles |
|---|---|---|---|
| `QueryController.listEnquiries` | GET | `/api/v1/manager/members/enquiries` | `JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`) |
| `QueryController.getBranchContext` | GET | `/api/v1/manager/members/enquiries/branch-context` | same |
| `QueryController.getEnquiryById` | GET | `/api/v1/manager/members/enquiries/:id` | same |
| `CommandController.createEnquiry` | POST | `/api/v1/manager/members/enquiries` | same + `IdempotencyInterceptor` |
| `CommandController.addFollowUp` | POST | `/api/v1/manager/members/enquiries/:id/follow-ups` | same + `IdempotencyInterceptor` |
| `CommandController.updateStatus` | PATCH | `/api/v1/manager/members/enquiries/:id/status` | same + `IdempotencyInterceptor` |
| `CommandController.bulkDeleteEnquiries` | POST | `/api/v1/manager/members/enquiries/bulk-delete` | same + `IdempotencyInterceptor` |
| `CommandController.deleteEnquiry` | DELETE | `/api/v1/manager/members/enquiries/:id` | same + `IdempotencyInterceptor` |

## 4. Frozen API Contract
All 8/8 routes match frontend `url_config.ts` and `api.ts`; see `members-enquiries-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
All domain fields (`id`, `branchId`, `name`, `phone`, `preferredShift`, `source`, `handledBy`, `status`, `lostReason`, `notes`, `enquiryDate`, `convertedMemberId`, `createdAt`, `followUps[{id,date,time,by,remark}]`) match FE contracts (read-only verified).

## 6. Query & Mutation Flow / Key Sequences
`HTTP -> Guards -> Controller (extractVerifiedActor, ParseUUIDPipe) -> ValidationPipe/DTO -> Service (guard helper, businessDate, buildPaginationMeta) -> Repository (parameterized SQL, FOR UPDATE, revision+1, audit_logs + outbox_events) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
Every read/write checks `library_id = $1::uuid`, `deleted_at IS NULL`, and enforces JWT `actorBranchId` (`403` on cross-branch). `branchId` query/body cannot override a branch-scoped JWT.

## 8. Data and State Architecture
- Owned/queried tables: `public.admin_enquiries` (`status: varchar(32)`, `revision: int4`), `public.admin_enquiry_follow_ups` (`revision: int4`), read-only `public.admin_branch_settings`, `public.branches`, `public.libraries`, transactional `public.audit_logs`, `public.outbox_events`.
- No PG enum types on `admin_enquiries` / `admin_enquiry_follow_ups` (live PG verified).
- Host registry note: `data-architecture-registry.json` marks `admin_enquiries`, `admin_enquiry_follow_ups`, `admin_branch_settings` as `false` (ADR-001 drift; read-only registry untouched).

## 9. Repository Layer & Query Methods
Base repo: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `getBranchContext`, `listEnquiries`, `getEnquiryById`.
Write repo: `createEnquiry`, `addFollowUp`, `updateStatus`, `softDeleteEnquiries`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache used in this submodule (no stale cache invalidation risk).

## 11. Event Emitter & Consumer Registry
- Emitted (registered in `src/core/event-registry.constants.ts:234-236`): `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`, `MEMBER.ENQUIRY.STATUS_UPDATED`.
- Consumed: none.

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs in this submodule (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `addFollowUp`, `updateStatus`, and `softDeleteEnquiries` acquire `FOR UPDATE` locks and bump `revision = revision + 1`.
- All 5 mutation routes declare `IdempotencyInterceptor` + `Idempotency-Key` Swagger header (shared interceptor persistence caveat remains `⚠️` in `manager-core`).

## 14. Error & Exception Registry
Dotted keys (`enquiries-locales/{en,hi}/manager-members-enquiries-errors.json`): `MANAGER.ENQUIRIES.{VALIDATION_FAILED, FORBIDDEN, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
- HTML/control-char sanitization in DTOs and service helper; parameterized SQL (`$1..$N`).
- RAG mapper strips PII (`name`, `phone`, `email`, `mobile`, `studentName`, `smartId`, `notes`, `libraryId`, `library_id`, `address`, secrets).
- All 4 write paths record `public.audit_logs` atomically inside `ds.transaction()`.

## 16. Approved External & Infrastructure Dependencies
Zero sibling submodule imports. 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` and stays `<= 200` lines.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Registry & Delete Event)**: `data-architecture-registry.json` lists `admin_enquiries`, `admin_enquiry_follow_ups`, `admin_branch_settings` as `false` while live PG contains them; no `MEMBER.ENQUIRY.DELETED` exists in `event-registry.constants.ts`, so soft-deletes record `audit_logs` only.
- **ADR-002 (Shared manager-core)**: `IdempotencyInterceptor` (inline DDL/RAM/DELETE) and `JwtAuthGuard` (`alg`/`iss`/`aud`) require shared-layer hardening outside this submodule.
- **ADR-003 (Unit 26 P0 Soft-Delete Tuple Bug Fix & Live DB Check — 2026-12-21)**: Fixed a **real P0 bug** in `ManagerMembersEnquiriesRepository.softDeleteEnquiries`: TypeORM `PostgresQueryRunner` returns `[rows, affectedCount]` for `UPDATE public.admin_enquiries ... RETURNING id`, causing `rows.map((r) => r.id)` to yield `[undefined, undefined]` and crashing `UPDATE public.admin_enquiry_follow_ups` with PG `22P02` (`500`) on `DELETE /:id` and `POST /bulk-delete`. Now safely unwraps `[rows, count]` and filters valid string UUIDs. Also replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`. Verified zero PG enum types on `admin_enquiries` / `admin_enquiry_follow_ups` in both `library_os_master` and `library_os_test` (`library_os_test` carries harmless extra legacy columns).

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (see `BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 27).

## 20. Standalone Run, Mock & Test Harness
- Harness: `enquiries-tests/harness/manager-members-enquiries.harness.ts`
- Fixtures: `enquiries-tests/fixtures/manager-members-enquiries-8states.fixture.ts`
- Unit spec: `enquiries-tests/unit/manager-members-enquiries.spec.ts`
- Live PG read-only spec: `enquiries-tests/unit/manager-members-enquiries-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `members-enquiries/` under `src/backend-manager/manager-modules/manager-members/`.
2. Register `MembersEnquiriesModule` in `manager-members.module.ts` (already wired).
3. Ensure live DB has `admin_enquiries`, `admin_enquiry_follow_ups`, `admin_branch_settings`, `branches`, `libraries`, `audit_logs`, `outbox_events`.
4. Relay `outbox_events` via host worker.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Enforced cross-branch `403`, `revision + 1`, tenant `businessDate`, calendar date validation, `audit_logs` + registered outbox events, PII-free envelope RAG, dotted EN/HI Roman Hinglish locales, `8/8` contract docs, behavioral & live PG read-only tests. |
