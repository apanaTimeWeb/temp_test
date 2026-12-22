---
feature: "manager-finance-renewals"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-renewals-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-renewals Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/finance/renewals` (`GET /`, `GET /export-csv`, `POST /:id/renew`, `POST /release-seats/auto`, `POST /:id/release-seat`, `POST /:id/reminder`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling finance submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `renewals-constants/manager-finance-renewals.constants.ts` | constants | Live PG modes, aliases, filters, limits, registered events, Rule 64 error/message keys |
| `renewals-controllers/manager-finance-renewals-query.controller.ts` | controller | `GET /` (envelope RAG) and `GET /export-csv` with verified actor scope & Swagger |
| `renewals-controllers/manager-finance-renewals-command.controller.ts` | controller | 4 POST endpoints with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `renewals-domain/manager-finance-renewals.domain.ts` | domain | Domain interfaces for renewal row, result, and seat release |
| `renewals-dto/manager-finance-renewals.dto.ts` | dto | Sanitized DTOs aligned with live PG mode enum and widths |
| `renewals-exceptions/manager-finance-renewals.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `renewals-locales/{en,hi}/manager-finance-renewals-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles |
| `renewals-mappers/manager-finance-renewals.mapper.ts` | mapper | Pure `BigInt` helpers, UTC date-add helper, and SQL row -> domain mapper |
| `renewals-mappers/manager-finance-renewals-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `renewals-repositories/manager-finance-renewals-audit.helper.ts` | helper | Shared SQL projection/joins, atomic `audit_logs`, registered outbox writer |
| `renewals-repositories/manager-finance-renewals-seat.helper.ts` | helper | Transactional single/auto seat-release SQL helpers using live PG `FREE`/`EXPIRED` enums |
| `renewals-repositories/manager-finance-renewals-read.repository.ts` | repository | Branch-scoped read SQL with `COUNT(*)`, `::bigint::text`, tie-breaker, tenant date |
| `renewals-repositories/manager-finance-renewals.repository.ts` | repository | Transactional renew, reminder, releaseSeat, autoReleaseSeats with `FOR UPDATE` |
| `renewals-services/manager-finance-renewals-guard.helper.ts` | helper | UUID/DB/branch/filter/mode/text/formula-safe CSV guards |
| `renewals-services/manager-finance-renewals.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `renewals-types/manager-finance-renewals.types.ts` | types | Internal actor, filter, SQL row, and write input interfaces |
| `finance-renewals.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceRenewalsQueryController.listRenewals` | GET | `/api/v1/manager/finance/renewals` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceRenewalsQueryController.exportCsv` | GET | `/api/v1/manager/finance/renewals/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceRenewalsCommandController.renewMember` | POST | `/api/v1/manager/finance/renewals/:id/renew` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceRenewalsCommandController.autoReleaseSeats` | POST | `/api/v1/manager/finance/renewals/release-seats/auto` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceRenewalsCommandController.releaseSeat` | POST | `/api/v1/manager/finance/renewals/:id/release-seat` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceRenewalsCommandController.sendReminder` | POST | `/api/v1/manager/finance/renewals/:id/reminder` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-renewals-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceRenewalsListPayloadSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `isSeatReleased` derived from `m.seat_id IS NULL` (never ghost `'RELEASED'` enum).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: tenant `businessDate` -> `ReadRepository` (`COUNT(*)`, branch joins, tie-breaker) -> `buildPaginationMeta` -> `ApiSuccess` (or RAG envelope).
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe cells, tenant business date filename.
- `POST /:id/renew`: `FOR UPDATE` -> `BigInt` math -> update `admin_members` (`revision + 1`) -> insert `manager_member_subscriptions` -> insert `admin_payments` -> `audit_logs` + `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` + `FINANCE.PAYMENT.CREATED`.
- `POST /:id/reminder`: branch check -> insert `admin_notifications` (title `<=160`, enum cast) -> `audit_logs` + `COMMUNICATION.NOTIFICATION.CREATED`.
- `POST /:id/release-seat` & `POST /release-seats/auto`: `FOR UPDATE` -> free seats (`'FREE'::public.admin_seats_status_enum`, `revision + 1`) -> update members (`seat_id=NULL`, `'EXPIRED'::public.admin_members_status_enum`, `revision + 1`) -> `audit_logs`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden`; `autoReleaseSeats` scoped to `actorBranchId` when present.

## 8. Data and State Architecture
- Cross-role write tables: `public.admin_members`, `public.admin_seats`, `public.admin_payments`, `public.admin_notifications`, `public.manager_member_subscriptions`.
- Same-DB reads: `public.branches`, `public.libraries`, `public.admin_membership_plans`, `public.admin_shifts`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: all 6 business tables absent from `data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listRenewals`.
- `Repository`: `renewMember`, `sendReminder`, `releaseSeat`, `autoReleaseSeats`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits registered events (`src/core/event-registry.constants.ts`): `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `FINANCE.PAYMENT.CREATED`, `COMMUNICATION.NOTIFICATION.CREATED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on all 4 POST mutation routes.
- `FOR UPDATE` locks and `revision = revision + 1` on `admin_members` and `admin_seats`.

## 14. Error & Exception Registry
- `MANAGER.RENEWALS.VALIDATION_FAILED` (`400`), `MANAGER.RENEWALS.FORBIDDEN` (`403`), `MANAGER.RENEWALS.CONFLICT` (`409`), `MANAGER.RENEWALS.NOT_FOUND` (`404`), `MANAGER.RENEWALS.DATABASE_UNAVAILABLE` (`503`), `MANAGER.RENEWALS.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Notification `title` truncated to live PG `varchar(160)` width.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Ghost `'RELEASED'` Status Fixed)**: Live PG `public.admin_members_status_enum` contains `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING` — `'RELEASED'` does NOT exist. Fixed reads to `m.seat_id IS NULL` and seat-release writes to `'EXPIRED'::public.admin_members_status_enum`.
- **ADR-002 (Test DB Enum Drift & Combined Audit Hardening, 2026-12-21)**: `library_os_test` drifted `admin_members.{status,fee_status}`, `admin_payments.{mode,status}`, `admin_seats.status`, and `admin_notifications.priority` to `text` whereas `library_os_master` uses real PG enums. Repository enum casts stay intact to match `master`; live TX rollback test aligns columns strictly inside `BEGIN ... ROLLBACK`. Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing `admin_members`, `admin_membership_plans`, `admin_seats`, `admin_payments`, `admin_notifications`, `manager_member_subscriptions` (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `renewals-tests/harness/manager-finance-renewals.harness.ts`
- Fixtures: `renewals-tests/fixtures/manager-finance-renewals-8states.fixture.ts`
- Unit spec: `renewals-tests/unit/manager-finance-renewals.spec.ts`
- Live read-only PG test: `renewals-tests/unit/manager-finance-renewals-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-renewals/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceRenewalsModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for the 3 registered events.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Eliminated P0 ghost `'RELEASED'` enum crash (`EXPIRED` + `seat_id IS NULL`), aligned payment modes (`BANK_TRANSFER->BANK`, rejected `CHEQUE`), replaced `CURRENT_DATE`/UTC clocks with tenant business date, replaced `::int` with `BigInt`, added cross-branch RBAC (`403`), branch-scoped joins & `autoReleaseSeats`, `revision + 1`, `title<=160`, `buildPaginationMeta`, bounded formula-safe CSV, envelope RAG PII strip, atomic `audit_logs` + 3 registered outbox events, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, 22-section docs, behavioral tests, and live read-only PG check. |
