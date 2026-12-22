---
feature: "manager-members-alumni"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-alumni-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager members-alumni Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/members/alumni` (`GET /`, `GET /active-members`, `POST /`, `DELETE /:id`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling submodules, rewriting applied migration `1796600000025`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `alumni-constants/manager-members-alumni.constants.ts` | constants | Live PG enums, registered events, limits, dotted Rule 64 keys |
| `alumni-controllers/manager-members-alumni-query.controller.ts` | controller | 2 GET routes with verified actor scope, Swagger, envelope RAG |
| `alumni-controllers/manager-members-alumni-command.controller.ts` | controller | `POST /` & `DELETE /:id` with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `alumni-domain/manager-members-alumni.domain.ts` | domain | Domain contract for alumni record |
| `alumni-dto/manager-members-alumni.dto.ts` | dto | Sanitized DTOs aligned with live PG widths (`designation<=160`) |
| `alumni-exceptions/manager-members-alumni.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `alumni-locales/{en,hi}/manager-members-alumni-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`6` error keys, `4` message keys) |
| `alumni-mappers/manager-members-alumni.mapper.ts` | mapper | Pure `BigInt` minor-unit & rounded major helpers + domain mapper |
| `alumni-mappers/manager-members-alumni-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `alumni-migrations/1796600000025-ManagerMembersAlumni-CreateTable.ts` | migration | Applied TENANT_DB migration (do NOT rewrite; see `ADR-001`) |
| `alumni-repositories/manager-members-alumni-record.entity.ts` | entity | TypeORM entity for `public.manager_alumni_records` |
| `alumni-repositories/manager-members-alumni-audit.helper.ts` | helper | Shared SQL projection, branch-scoped join, atomic `audit_logs`, registered outbox helper |
| `alumni-repositories/manager-members-alumni-read.repository.ts` | repository | Branch-scoped read SQL (`branchBelongsToLibrary`, `listAlumni`, `getById`, `listActiveMembers`) |
| `alumni-repositories/manager-members-alumni.repository.ts` | repository | Transactional `archiveMemberAsAlumni` and `deleteAlumniRecord` with `FOR UPDATE` |
| `alumni-services/manager-members-alumni-guard.helper.ts` | helper | UUID/DB/branch/status/date/text guards and `runAlumniOp` |
| `alumni-services/manager-members-alumni.service.ts` | service | Orchestration with `buildPaginationMeta` |
| `alumni-types/manager-members-alumni.types.ts` | types | Internal actor, filter, SQL row, active member, and write input interfaces |
| `members-alumni.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerMembersAlumniQueryController.listAlumni` | GET | `/api/v1/manager/members/alumni` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersAlumniQueryController.listActiveMembers` | GET | `/api/v1/manager/members/alumni/active-members` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersAlumniCommandController.createAlumniRecord` | POST | `/api/v1/manager/members/alumni` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersAlumniCommandController.deleteAlumniRecord` | DELETE | `/api/v1/manager/members/alumni/:id` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `members-alumni-backend-contract.md` (updated from 2/4 to 4/4 endpoints).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerMembersAlumniRecordsListSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `securityDeposit` computed via `BigInt` rounding (`(heldBig + 50n) / 100n`) subtracting `deduction_amount_minor`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch check -> `listAlumni` (`COUNT(*)`, branch-scoped join, `, a.id DESC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /active-members`: branch-scoped active/suspended members with net held deposit (`GREATEST(dep - ded, 0)`).
- `POST /`: `FOR UPDATE` member -> cross-branch `403` / duplicate alumni `409` -> insert `manager_alumni_records` (enum casts, no `revision`) -> optional `admin_security_deposits` (`REFUNDED`, `revision + 1`) -> release `admin_seats`/`manager_seat_allocation_history`/`admin_lockers` (`revision + 1`) -> update `admin_members` (`EXPIRED`, `revision + 1`) -> `audit_logs` + registered outbox events.
- `DELETE /:id`: `FOR UPDATE` -> cross-branch `403` / missing `404` -> soft-delete (`deleted_at = NOW()`) -> `audit_logs`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 4 endpoints; all joins (`m`, `s`, `d`) and mutations include `branch_id`.

## 8. Data and State Architecture
- Owned table: `public.manager_alumni_records`.
- Cross-role write tables: `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.admin_security_deposits`, `public.manager_seat_allocation_history`.
- Same-DB reads: `public.branches`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: all 6 business tables absent from `backend/database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `listAlumni`, `getById`, `listActiveMembers`.
- `Repository`: `archiveMemberAsAlumni`, `deleteAlumniRecord`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits only registered events (`src/core/event-registry.constants.ts` lines 158, 163, 230): `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on both mutation routes (`POST /`, `DELETE /:id`).
- `FOR UPDATE` row locks; `revision = revision + 1` on `admin_members`, `admin_seats`, `admin_lockers`, and `admin_security_deposits`.

## 14. Error & Exception Registry
- `MANAGER.ALUMNI.VALIDATION_FAILED` (`400`), `MANAGER.ALUMNI.FORBIDDEN` (`403`), `MANAGER.ALUMNI.CONFLICT` (`409`), `MANAGER.ALUMNI.NOT_FOUND` (`404`), `MANAGER.ALUMNI.DATABASE_UNAVAILABLE` (`503`), `MANAGER.ALUMNI.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- HTML tags and control characters stripped from text inputs.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Migration `1796600000025` vs Live PG Schema Drift)**: Applied migration `1796600000025` declares `current_status varchar(32)`, `deposit_settlement_status varchar(32)`, and `revision integer NOT NULL DEFAULT 0`, whereas live PG `public.manager_alumni_records` uses enum types (`manager_alumni_records_current_status_enum`, `manager_alumni_records_deposit_settlement_status_enum`) and has NO `revision` column. Runtime SQL strictly uses enum casts and omits `revision` updates on `manager_alumni_records`. Applied migration is NOT rewritten.
- **ADR-002 (Unit 24 Live `library_os_test` Column Drift & P0 Outbox Bug Fix — 2026-12-21)**: `public.manager_alumni_records` (`current_status`, `deposit_settlement_status` enums) and `public.manager_seat_allocation_history.status` enum match 1:1 between `library_os_master` and `library_os_test`. However, `library_os_test` has `text` drift on `admin_lockers.status`, `admin_members.{status,fee_status}`, `admin_seats.status`, and `admin_security_deposits.status` (all real PG enums on `library_os_master`). Runtime SQL strictly preserves `master` enum casts; transactional tests align those 4 columns only inside rolled-back `BEGIN ... ROLLBACK` transactions. Also fixed a **real P0 bug** in `ManagerMembersAlumniRepository.archiveMemberAsAlumni`: TypeORM's `PostgresQueryRunner` returns `[rows, affectedCount]` for `UPDATE public.admin_security_deposits ... RETURNING id`, causing `dep.id` to be `undefined` and crashing `INSERT INTO public.outbox_events` with PG `23502` (`500`) whenever a graduating member had a held deposit; now safely unwraps `[rows, count]` and guards `dep?.id`.
- Host `data-architecture-registry.json` missing 6 business tables (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `alumni-tests/harness/manager-members-alumni.harness.ts`
- Fixtures: `alumni-tests/fixtures/manager-members-alumni-8states.fixture.ts`
- Unit spec: `alumni-tests/unit/manager-members-alumni.spec.ts`
- Live read-only PG test: `alumni-tests/unit/manager-members-alumni-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `members-alumni/` under `src/backend-manager/manager-modules/manager-members/`.
2. Import `MembersAlumniModule` in `manager-members.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for the 3 registered events.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Enforced cross-branch RBAC (`403`) and branch-scoped joins/writes across all 4 routes, added duplicate alumni `409`, live PG enum casts (no fake `revision` on `manager_alumni_records` per `ADR-001`), `revision + 1` on `admin_members`/`admin_seats`/`admin_lockers`/`admin_security_deposits`, `BigInt` minor-unit & net-deposit rounding, calendar-date guard, `designation<=160`, `buildPaginationMeta`, envelope RAG PII strip, atomic `audit_logs` + 3 registered outbox events, 1:1 EN/HI Roman Hinglish locales, `7/7` contracts, 4/4 `contract.md`, 22-section `feature.md`, behavioral tests, and live read-only PG check. |
