---
feature: "manager-members-group-admission"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-group-admission-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager members-group-admission Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/manager/members/group-admission` (`GET /`, `GET /branch-context`, `GET /options`, `GET /:id`, `POST /`).
- **In-Scope**: Services, guard helper, audit/outbox helper, SQL constants/helpers, base/mid/write repositories, DTOs, mappers, exceptions, EN/HI Roman Hinglish locales, entity preserved (`ADR-001`), behavioral & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud`), `IdempotencyInterceptor` (inline DDL / RAM `Map`), `outbox_events` relay worker, and CI security scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `members-group-admission.module.ts` | module | NestJS module registration |
| `group-admission-constants/manager-members-group-admission.constants.ts` | constants | Payment modes, limits, registered events, dotted keys |
| `group-admission-types/manager-members-group-admission.types.ts` | types | Actor, SQL row, options, member/create input interfaces |
| `group-admission-domain/manager-members-group-admission.domain.ts` | domain | Domain interfaces |
| `group-admission-dto/manager-members-group-admission.dto.ts` | dto | Sanitized `class-validator` DTOs with enum `paymentMode` |
| `group-admission-exceptions/manager-members-group-admission.exceptions.ts` | exception | Typed `400`/`403`/`404`/`409`/`500`/`503` exceptions |
| `group-admission-mappers/manager-members-group-admission.mapper.ts` | mapper | `parseSafeGroupMinor` + domain mapping |
| `group-admission-mappers/manager-members-group-admission-rag.mapper.ts` | mapper | Envelope-preserving PII-stripped RAG projection |
| `group-admission-services/manager-members-group-admission-guard.helper.ts` | helper | UUID/DB/branch/mode/text/UTC-date/`BigInt` split/PG error guards |
| `group-admission-services/manager-members-group-admission.service.ts` | service | Orchestration, tenant `businessDate`, `buildPaginationMeta` |
| `group-admission-repositories/manager-members-group-admission-audit.helper.ts` | helper | Atomic `audit_logs` & registered outbox writer |
| `group-admission-repositories/manager-members-group-admission-sql.constants.ts` | sql | Parameterized SQL with explicit PG enum casts |
| `group-admission-repositories/manager-members-group-admission-sql.helper.ts` | sql | Branch-scoped list query builder |
| `group-admission-repositories/manager-members-group-admission-base.repository.ts` | repository | Branch checks, tenant date, `getBranchContext` |
| `group-admission-repositories/manager-members-group-admission-mid.repository.ts` | repository | Read SQL (`listGroups`, `getGroupById`, `getGroupOptions`) |
| `group-admission-repositories/manager-members-group-admission.repository.ts` | repository | Transactional `createGroupAdmission` |
| `group-admission-repositories/manager-members-group-admission-group.entity.ts` | entity | Preserved entity (`ADR-001`) |
| `group-admission-controllers/manager-members-group-admission-query.controller.ts` | controller | 4 GET routes with actor scope & Swagger |
| `group-admission-controllers/manager-members-group-admission-command.controller.ts` | controller | 1 POST route with idempotency & Swagger |

## 3. Controller & Endpoint Inventory
5/5 routes (`GET /`, `GET /branch-context`, `GET /options`, `GET /:id`, `POST /`) under `/api/v1/manager/members/group-admission`.

## 4. Frozen API Contract
All 5/5 routes match frontend `url_config.ts` and `api.ts`; see `members-group-admission-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Batch list (`id`, `groupName`, `createdAt`, `memberCount`, `shiftName`, `status`), options (`branchId`, `plans`, `shifts`, `availableSeats`, `seats`), and create response (`id`, `members`) align with `ManagerMembersGroupAdmissionApiSchema.ts`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP -> Guards -> Controller (extractVerifiedActor, ParseUUIDPipe) -> ValidationPipe/DTO -> Service (guard helper, businessDate, BigInt split) -> Repository (branch/plan/shift/seat/locker locks, explicit enum casts, revision+1, audit_logs + registered outbox_events) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Every query, join subquery, option lookup, and mutation enforces `library_id`, `branch_id`, and `deleted_at IS NULL`; cross-branch returns `403`.

## 8. Data and State Architecture
- Live PG enum columns verified: `manager_admission_groups_status_enum`, `admin_members_status_enum`, `admin_members_fee_status_enum`, `admin_membership_plans_status_enum`, `admin_seats_status_enum`, `admin_lockers_status_enum`, `admin_payments_mode_enum`, `admin_payments_status_enum`, `manager_member_subscriptions_status_enum`, `manager_seat_allocation_history_status_enum`.
- `revision: int4` exists on `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers`, `admin_membership_plans`, `admin_payments`; **absent** on `manager_admission_groups`, `manager_seat_allocation_history`, `manager_member_subscriptions`.
- Applied migration `1796600000026` untouched (`ADR-001` drift noted).

## 9. Repository Layer & Query Methods
Base: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `getBranchContext`. Mid: `listGroups`, `getGroupById`, `getGroupOptions`. Write: `lockAndValidateResources`, `createGroupAdmission`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache used in this submodule.

## 11. Event Emitter & Consumer Registry
- Emitted (registered): `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.PAYMENT.CREATED`.
- Consumed: none.

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` locks on selected `admin_seats` and `admin_lockers`; duplicate seat/locker/phone rejected with `409`; PG `23505 -> 409`, `22P02 -> 400`.
- `POST /` wired with `IdempotencyInterceptor` + `Idempotency-Key` Swagger header.

## 14. Error & Exception Registry
Dotted keys: `MANAGER.GROUP_ADMISSION.{VALIDATION_FAILED, FORBIDDEN, CONFLICT, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
HTML/control-char sanitization, parameterized SQL (`$1..$N`), RAG PII stripping (including coordinator & nested `members`), redacted atomic `audit_logs`.

## 16. Approved External & Infrastructure Dependencies
Zero sibling imports. `7/7` declared contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` / `// FLOW:` and stays `<= 200` lines (`ARCHITECTURE-EXCEPTION` removed).

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Migration `1796600000026` & Registry Drift)**: Applied migration defines `manager_admission_groups.status` as `varchar(32)` + `revision integer`, whereas live PG uses `manager_admission_groups_status_enum` and has NO `revision` column. Tables are also absent from read-only `data-architecture-registry.json`. Applied migration NOT rewritten.
- **ADR-002 (Shared `manager-core`)**: `IdempotencyInterceptor` and `JwtAuthGuard` hardening belong to `manager-core`.
- **ADR-003 (Unit 27 Live `library_os_test` Column Drift & Defensive Unwrap — 2026-12-21)**: `manager_admission_groups`, `manager_member_subscriptions`, and `manager_seat_allocation_history` enums match 1:1 between `library_os_master` and `library_os_test`. However, `library_os_test` has `text` drift on `admin_lockers.status`, `admin_members.{status,fee_status}`, `admin_membership_plans.status`, `admin_payments.{mode,status}`, and `admin_seats.status` (all real PG enums on `library_os_master`). Runtime SQL strictly keeps `master` enum casts; TX tests align those columns only inside rolled-back `BEGIN ... ROLLBACK` transactions. Added defensive tuple unwrap for `SQL_QUERY_4` (`INSERT ... RETURNING`) and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (`BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 28).

## 20. Standalone Run, Mock & Test Harness
Harness, 8-state fixture, behavioral unit spec, and live PG read-only integration spec live under `group-admission-tests/`.

## 21. Module Portability & Host Integration Guide
Keep under `src/backend-manager/manager-modules/manager-members/members-group-admission/`; already registered in `manager-members.module.ts`. Relay `outbox_events` via host worker.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Enforced cross-branch `403`, live PG enum casts, locker validation & allocation, active shift/plan checks, `BigInt` split & safe price parse, tenant `businessDate`, `revision + 1` on seats/lockers, atomic `audit_logs` + 4 registered outbox events, PII-free envelope RAG, EN/HI Roman Hinglish locales, `5/5` contract docs, `<=200L` refactor, behavioral & live PG read-only tests. |
