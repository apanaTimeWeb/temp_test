---
feature: "manager-members-directory"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-directory-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager members-directory Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/manager/members/directory` (`GET /`, `GET /edit-options`, `GET /export-csv`, `GET /:id`, `PATCH /:id/status`, `POST /:id/graduate`, `PATCH /:id`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `directory-constants/manager-members-directory.constants.ts` | constants | Live PG enums, `ON_LEAVE` alias, registered events, limits, dotted Rule 64 keys |
| `directory-controllers/manager-members-directory-query.controller.ts` | controller | 4 GET routes with verified actor scope, Swagger, envelope RAG |
| `directory-controllers/manager-members-directory-command.controller.ts` | controller | 3 mutation routes with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `directory-domain/manager-members-directory.domain.ts` | domain | Domain contracts for directory member & document |
| `directory-dto/manager-members-directory.dto.ts` | dto | Sanitized DTOs aligned with live PG widths (`department<=80`, `phone<=32`, `email<=254`) |
| `directory-exceptions/manager-members-directory.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `directory-locales/{en,hi}/manager-members-directory-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`6` error keys, `7` message keys) |
| `directory-mappers/manager-members-directory.mapper.ts` | mapper | Pure `BigInt` minor-unit helper, UI status mapper, SQL row -> domain mapper |
| `directory-mappers/manager-members-directory-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping all PII keys |
| `directory-repositories/manager-members-directory-audit.helper.ts` | helper | Shared SQL projection, branch-scoped joins, atomic `audit_logs`, registered outbox helper |
| `directory-repositories/manager-members-directory-read.repository.ts` | repository | Branch-scoped read SQL (`listMembers`, `getMemberById`, `getEditOptions`, tenant date) |
| `directory-repositories/manager-members-directory-profile.helper.ts` | helper | Branch-scoped plan/shift/seat/locker lookups, occupied-seat `409`, seat swap |
| `directory-repositories/manager-members-directory.repository.ts` | repository | Transactional `updateMemberStatus`, `updateMemberProfile`, `graduateMember` |
| `directory-services/manager-members-directory-guard.helper.ts` | helper | UUID/DB/branch/status/date/text/formula-safe CSV guards and `runDirOp` |
| `directory-services/manager-members-directory.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `directory-types/manager-members-directory.types.ts` | types | Internal actor, filter, SQL row, edit options, and graduation interfaces |
| `members-directory.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerMembersDirectoryQueryController.listMembers` | GET | `/api/v1/manager/members/directory` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryQueryController.getEditOptions` | GET | `/api/v1/manager/members/directory/edit-options` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryQueryController.exportCsv` | GET | `/api/v1/manager/members/directory/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryQueryController.getMemberById` | GET | `/api/v1/manager/members/directory/:id` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryCommandController.updateStatus` | PATCH | `/api/v1/manager/members/directory/:id/status` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryCommandController.graduateMember` | POST | `/api/v1/manager/members/directory/:id/graduate` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerMembersDirectoryCommandController.updateProfile` | PATCH | `/api/v1/manager/members/directory/:id` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `members-directory-backend-contract.md` (updated from 5/7 to 7/7 endpoints).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerMembersDirectoryListApiSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `ON_LEAVE` UI status alias safely maps to live PG `'SUSPENDED'` across both reads and writes.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch check -> `listMembers` (`ON_LEAVE->SUSPENDED`, live enum cast, branch-scoped joins, `, m.id DESC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /edit-options`: `BigInt` plan `priceMinor`, branch-scoped shifts/seats/lockers with `, id ASC` tie-breakers.
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe CSV cells, tenant business date filename.
- `PATCH /:id/status`: `FOR UPDATE` -> cross-branch `403` -> live enum cast + `revision + 1` -> optional seat release -> `audit_logs` + registered events.
- `PATCH /:id`: `FOR UPDATE` -> branch-scoped ref lookups (`shift`, `seat`, `locker`) + occupied-seat `409` -> update member (`revision + 1`) -> seat swap (`revision + 1`) -> `audit_logs` + registered events.
- `POST /:id/graduate`: `FOR UPDATE` -> upsert `manager_alumni_records` (enum casts, no `revision`) -> optional deposit refund + seat/locker release (`revision + 1`) -> update member (`EXPIRED`, `revision + 1`) -> `audit_logs` + registered events.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 7 endpoints; all joins (`s`, `sh`, `lk`, `ref`) and ref lookups enforce `branch_id`.

## 8. Data and State Architecture
- Cross-role write tables: `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.admin_security_deposits`, `public.manager_alumni_records`, `public.manager_seat_allocation_history`.
- Same-DB reads: `public.admin_membership_plans`, `public.admin_shifts`, `public.branches`, `public.libraries`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: all 8 business tables absent from `backend/database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listMembers`, `getMemberById`, `getEditOptions`.
- `Repository`: `updateMemberStatus`, `updateMemberProfile`, `graduateMember`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits only registered events (`src/core/event-registry.constants.ts` lines 158, 163, 176, 230): `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on all 3 mutation routes.
- `FOR UPDATE` row locks on member & target seat; `revision = revision + 1` on `admin_members`, `admin_seats`, `admin_lockers`, and `admin_security_deposits`.

## 14. Error & Exception Registry
- `MANAGER.MEMBERS_DIR.VALIDATION_FAILED` (`400`), `MANAGER.MEMBERS_DIR.FORBIDDEN` (`403`), `MANAGER.MEMBERS_DIR.CONFLICT` (`409`), `MANAGER.MEMBERS_DIR.NOT_FOUND` (`404`), `MANAGER.MEMBERS_DIR.DATABASE_UNAVAILABLE` (`503`), `MANAGER.MEMBERS_DIR.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `smartId`, `address`, `dob`, `guardian`, `emergencyContact`, `referredBy`, `documents`, `libraryId`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- HTML tags and control characters stripped from text inputs.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (P0 Ghost `'ON_LEAVE'` Read Filter Crash & Alumni `revision` Drift Fixed)**: Live PG `public.admin_members_status_enum` only has `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING`. Old `buildWhere()` passed raw `'ON_LEAVE'` on reads (guaranteed `22P02` crash). Fixed by mapping `'ON_LEAVE' -> 'SUSPENDED'` across both reads and writes with explicit enum cast. Also `public.manager_alumni_records` has no `revision` column in live PG, so graduation upserts omit `revision`.
- **ADR-002 (Unit 25 Live `library_os_test` Column Drift & P0 Outbox Bug Fix — 2026-12-21)**: `manager_alumni_records.{current_status,deposit_settlement_status}` and `manager_seat_allocation_history.status` enums match 1:1 between `library_os_master` and `library_os_test`. However, `library_os_test` has `text` drift on `admin_lockers.status`, `admin_members.{status,fee_status}`, `admin_membership_plans.status`, `admin_seats.status`, and `admin_security_deposits.status` (all real PG enums on `library_os_master`). Runtime SQL strictly preserves `master` enum casts; TX tests align those columns only inside rolled-back `BEGIN ... ROLLBACK` transactions. Also fixed a **real P0 bug** in `ManagerMembersDirectoryRepository.graduateMember`: TypeORM returns `[rows, affectedCount]` for `UPDATE public.admin_security_deposits ... RETURNING id`, causing `dep.id` to be `undefined` and crashing `INSERT INTO public.outbox_events` with PG `23502` (`500`); now safely unwraps `[rows, count]` and guards `dep?.id`. Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing 8 business tables (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `directory-tests/harness/manager-members-directory.harness.ts`
- Fixtures: `directory-tests/fixtures/manager-members-directory-8states.fixture.ts`
- Unit spec: `directory-tests/unit/manager-members-directory.spec.ts`
- Live read-only PG test: `directory-tests/unit/manager-members-directory-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `members-directory/` under `src/backend-manager/manager-modules/manager-members/`.
2. Import `MembersDirectoryModule` in `manager-members.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for the 4 registered events.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed P0 `'ON_LEAVE'` read crash (`ON_LEAVE->SUSPENDED`), enforced cross-branch RBAC (`403`), branch-scoped joins & profile ref lookups (`shift`/`seat`/`locker`) + occupied-seat `409`, `BigInt` `priceMinor`, DTO width alignment (`department<=80`, `phone<=32`, `email<=254`), calendar-date guards, live PG enum casts, `revision + 1` on 4 tables, tenant `businessDate`, `buildPaginationMeta`, bounded formula-safe CSV (`1000`), complete envelope RAG PII strip, atomic `audit_logs` + 4 registered outbox events, split into `<=200L` files, 1:1 EN/HI Roman Hinglish locales, `7/7` contracts, 7/7 `contract.md`, 22-section `feature.md` (`ADR-001`), behavioral tests, and live read-only PG check. |
