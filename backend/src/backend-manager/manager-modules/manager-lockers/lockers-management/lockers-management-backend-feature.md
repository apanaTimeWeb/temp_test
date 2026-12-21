---
feature: "manager-lockers-management"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "lockers-management-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager lockers-management Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/lockers` (`GET /`, `GET /member-options`, `POST /`, `POST /:lockerId/allot`, `PATCH /:lockerId/release`, `PATCH /:lockerId/report-lost-key`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `management-constants/manager-lockers-management.constants.ts` | constants | Live PG enums, registered events, limits, dotted Rule 64 keys |
| `management-controllers/manager-lockers-management-query.controller.ts` | controller | 2 GET routes with verified actor scope, Swagger, envelope RAG |
| `management-controllers/manager-lockers-management-command.controller.ts` | controller | 4 mutation routes with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `management-domain/manager-lockers-management.domain.ts` | domain | Domain contract for locker cell |
| `management-dto/manager-lockers-management.dto.ts` | dto | Sanitized DTOs aligned with live PG enums and column widths |
| `management-exceptions/manager-lockers-management.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `management-locales/{en,hi}/manager-lockers-management-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`6` error keys, `6` message keys) |
| `management-mappers/manager-lockers-management.mapper.ts` | mapper | Pure `BigInt` minor-unit helpers and SQL row -> domain mapper |
| `management-mappers/manager-lockers-management-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `management-repositories/manager-lockers-management-audit.helper.ts` | helper | Shared SQL projection, branch-scoped joins, atomic `audit_logs`, registered outbox helper |
| `management-repositories/manager-lockers-management-base.repository.ts` | repository | Read SQL (`branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listLockers`, `getById`, `listMemberOptions`) |
| `management-repositories/manager-lockers-management.repository.ts` | repository | Transactional `createLocker`, `allotLocker`, `releaseLocker`, `reportLostKey` with `FOR UPDATE` |
| `management-services/manager-lockers-management-guard.helper.ts` | helper | UUID/DB/branch/status/date/text guards and `runLockerOp` |
| `management-services/manager-lockers-management.service.ts` | service | Orchestration with `buildPaginationMeta` and tenant business date |
| `management-types/manager-lockers-management.types.ts` | types | Internal actor, filter, SQL row, member option, and write input interfaces |
| `lockers-management.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerLockersManagementQueryController.listLockers` | GET | `/api/v1/manager/lockers` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerLockersManagementQueryController.listMemberOptions` | GET | `/api/v1/manager/lockers/member-options` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerLockersManagementCommandController.createLocker` | POST | `/api/v1/manager/lockers` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerLockersManagementCommandController.allotLocker` | POST | `/api/v1/manager/lockers/:lockerId/allot` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerLockersManagementCommandController.releaseLocker` | PATCH | `/api/v1/manager/lockers/:lockerId/release` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerLockersManagementCommandController.reportLostKey` | PATCH | `/api/v1/manager/lockers/:lockerId/report-lost-key` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `lockers-management-backend-contract.md` (updated from 4/6 to 6/6 endpoints).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerLockersManagementListSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `lostKeyFineMinor` returned safely via `BigInt`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch check -> `listLockers` (`COUNT(*)`, live enum cast, branch-scoped joins, `, l.id ASC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /member-options`: branch-scoped active members with `locker_id IS NULL`.
- `POST /`: branch check -> duplicate `locker_code` `409` -> insert `admin_lockers` -> `audit_logs` + `ADMIN.LOCKERS_MATRIX.CREATED`.
- `POST /:lockerId/allot`: `FOR UPDATE` locker & member -> busy `409` -> JWT `allotted_by_staff_id`/`allotted_by_manager` -> update locker & member (`revision + 1`) -> `audit_logs` + `ADMIN.LOCKERS_MATRIX.UPDATED`.
- `PATCH /:lockerId/release`: `FOR UPDATE` -> already free `409` -> update locker & member (`revision + 1`) -> `audit_logs` + `ADMIN.LOCKERS_MATRIX.UPDATED`.
- `PATCH /:lockerId/report-lost-key`: `FOR UPDATE` -> static parameterized SQL (no fragment interpolation) -> optional `admin_security_deposits` `FOR UPDATE` + `BigInt` cap + `FORFEITED` transition + `revision + 1` -> insert `manager_fines` (`PAID` or `PENDING`, never `'UNPAID'`) -> `audit_logs` + registered outbox events.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 6 endpoints; all joins (`m`, `s`, `sh`) and deposit deductions enforce `branch_id`.

## 8. Data and State Architecture
- Cross-role write tables: `public.admin_lockers`, `public.admin_members`, `public.admin_security_deposits`, `public.manager_fines`.
- Same-DB reads: `public.admin_seats`, `public.admin_shifts`, `public.branches`, `public.libraries`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: all 7 business/settings tables absent from `backend/database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `BaseRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listLockers`, `getById`, `listMemberOptions`.
- `Repository`: `createLocker`, `allotLocker`, `releaseLocker`, `reportLostKey`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits only registered events (`src/core/event-registry.constants.ts` lines 156, 158, 230): `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on all 4 mutation routes.
- `FOR UPDATE` row locks + `revision = revision + 1` on `admin_lockers`, `admin_members`, and `admin_security_deposits`.

## 14. Error & Exception Registry
- `MANAGER.LOCKERS.VALIDATION_FAILED` (`400`), `MANAGER.LOCKERS.FORBIDDEN` (`403`), `MANAGER.LOCKERS.CONFLICT` (`409`), `MANAGER.LOCKERS.NOT_FOUND` (`404`), `MANAGER.LOCKERS.DATABASE_UNAVAILABLE` (`503`), `MANAGER.LOCKERS.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `student`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- Zero SQL string interpolation in `reportLostKey`.
- HTML tags and control characters stripped from text inputs.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (P0 Ghost `'UNPAID'` Fine Status Fixed)**: Live PG `public.manager_fines_status_enum` contains only `PENDING`, `PAID`, `WAIVED`, `OVERDUE`. Old `reportLostKey()` inserted `'UNPAID'`, causing a guaranteed live PG `22P02` crash whenever `fineMinor > 0` and `deductFromDeposit = false`. Fixed to `'PENDING'::public.manager_fines_status_enum`.
- **ADR-002 (Unit 32 Live `library_os_test` Column Drift & Hardening — 2026-12-21)**: All 8 referenced tables (`admin_lockers`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_security_deposits`, `manager_fines`, `audit_logs`, `outbox_events`) exist on both `library_os_master` and `library_os_test`. `manager_fines` enums match 1:1; `library_os_test` has `text` drift on `admin_lockers.status`, `admin_members.{fee_status,status}`, `admin_seats.status`, and `admin_security_deposits.status`. Runtime SQL preserves `master` enum casts; TX tests align those 5 columns strictly inside rolled-back `BEGIN ... ROLLBACK` transactions. Replaced UTC fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA` and added PG `23505` (`409`) / `22P02` (`400`) mapping in `runLockerOp()`.
- Host `data-architecture-registry.json` missing `admin_lockers`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_security_deposits`, `manager_fines`, `admin_branch_settings` (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `management-tests/harness/manager-lockers-management.harness.ts`
- Fixtures: `management-tests/fixtures/manager-lockers-management-8states.fixture.ts`
- Unit spec: `management-tests/unit/manager-lockers-management.spec.ts`
- Live read-only PG test: `management-tests/unit/manager-lockers-management-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `lockers-management/` under `src/backend-manager/manager-modules/manager-lockers/`.
2. Import `LockersManagementModule` in `manager-lockers.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for the 3 registered events.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed P0 ghost `'UNPAID'` enum crash in `manager_fines` (`PENDING`), fixed `admin_security_deposits` `FOR UPDATE` + `BigInt` cap + `FORFEITED` + `revision + 1`, enforced cross-branch RBAC (`403`) and branch-scoped joins across all 6 routes, prioritized JWT `actorId`, eliminated SQL string interpolation, added live PG enum casts, `revision + 1` on `admin_lockers`/`admin_members`, tenant `businessDate`, `buildPaginationMeta`, envelope RAG PII strip, atomic `audit_logs` + 3 registered outbox events, 1:1 EN/HI Roman Hinglish locales, `7/7` contracts, 6/6 `contract.md`, 22-section `feature.md` (`ADR-001`), behavioral tests, and live read-only PG check. |
