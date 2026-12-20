---
feature: "admin-communication-complaints"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "communication-complaints-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "AUDITED_AND_VERIFIED_MODULE_SCOPED"
portability_score: "MODULE_SCOPED_PASS (host/env follow-ups tracked in AI_REPAIR_SCOPE.md)"
---

# Admin communication-complaints Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope:** 3 HTTP routes under `/api/v1/admin/communication/complaints` owned by `AdminCommunicationComplaintsQueryController` and `AdminCommunicationComplaintsCommandController`; `AdminCommunicationComplaintsService`; concern-split repositories (`read`, `write`, facade); owned table `public.admin_complaints`.
- **Non-Scope / Delegated:** Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant extraction (`AdminTenantScope`), idempotency interceptor (`IdempotencyInterceptor`), global exception filter, BullMQ outbox relay, and event registry live in `admin-core/` or `src/core/`. No sibling modules imported.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-complaints.module.ts` | module | NestJS module registration |
| `complaints-constants/admin-communication-complaints.constants.ts` | constants | Enums, Rule 50 events, messages, error codes |
| `complaints-controllers/admin-communication-complaints-command.controller.ts` | controller | 2 mutation routes (`POST`, `PATCH :id/status`) |
| `complaints-controllers/admin-communication-complaints-query.controller.ts` | controller | 1 query route (`GET`) with `?format=rag` |
| `complaints-domain/admin-communication-complaints.domain.ts` | domain | Pure domain types |
| `complaints-dto/admin-communication-complaints.dto.ts` | dto | Create, UpdateStatus, ListQuery DTOs |
| `complaints-exceptions/admin-communication-complaints.exceptions.ts` | exception | Typed HTTP exceptions with `messageKey` & `validationErrors` |
| `complaints-mappers/admin-communication-complaints.mapper.ts` | mapper | Row->Domain with anonymous masking & `escapeLikePattern` |
| `complaints-mappers/admin-communication-complaints-rag.mapper.ts` | mapper | `?format=rag` projection with PII stripping |
| `complaints-repositories/admin-communication-complaints-complaint.entity.ts` | entity | TypeORM entity for `public.admin_complaints` |
| `complaints-repositories/admin-communication-complaints-read.repository.ts` | repository | Scoped list, `FOR UPDATE OF c`, branch check |
| `complaints-repositories/admin-communication-complaints-write.repository.ts` | repository | Qualified `RETURNING` writes, tenant-tz `resolved_date`, `audit_logs`, `outbox_events` |
| `complaints-repositories/admin-communication-complaints.repository.ts` | repository | Thin injectable facade |
| `complaints-services/admin-communication-complaints.service.ts` | service | Orchestration + validation + atomic audit/outbox |
| `complaints-types/admin-communication-complaints.types.ts` | types | Internal SQL row, filter, write, audit, outbox types |
| `complaints-migrations/1796500000004-...` | migration | Registered initial migration (untouched, Rule 24) |
| `complaints-migrations/1796600000003-...` | migration | Registered `student_name` migration (untouched, Rule 24) |
| `contracts/core-contracts.stub.ts` | contract | 7/7 host contract slots |

## 3. Controller & Endpoint Inventory
| Controller | Verb | Path | Guards | Roles | Idempotency |
|---|---|---|---|---|---|
| `QueryController.listComplaints` | `GET` | `/api/v1/admin/communication/complaints` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `CommandController.createComplaint` | `POST` | `/api/v1/admin/communication/complaints` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required (`Idempotency-Key`) |
| `CommandController.updateStatus` | `PATCH` | `/api/v1/admin/communication/complaints/:id/status` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required (`Idempotency-Key`) |

## 4. Frozen API Contract
See `communication-complaints-backend-contract.md` for full DTO field specs, status codes, and event payloads.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_communication/communication_complaints/` (`url_config.ts`, `api.ts`, `Schema.ts`, `_features.md`):
- Endpoints: 3/3 frontend routes match backend routes exactly.
- Response fields: all 15 frontend Zod fields (`id`, `branchId`, `branchName`, `anonymous`, `subject`, `description`, `status`, `priority`, `category`, `isEscalatedToHq`, `seatNumber`, `studentName`, `studentPhone`, `resolvedBy`, `resolvedDate`, `resolvedNote`, `createdAt`) match.

## 6. Query & Mutation Flow / Key Sequences
- Reads: Controller -> `Service` -> `Repository` -> `read.repository.ts` -> PostgreSQL (`library_id` + optional `branch_id` + `deleted_at IS NULL`).
- Mutations: Controller (`IdempotencyInterceptor`) -> `Service` -> `ds.transaction` -> `branchBelongsToLibrary` (create) or `FOR UPDATE OF c` (update) -> `write.repository.ts` -> `audit_logs` + `outbox_events`.

## 7. Security, Multi-Tenancy & RBAC
- Authoritative `libraryId` and `actorId` come from verified JWT (`AdminTenantScope`). `x-library-id` is optional hint only.
- Missing/invalid `actorId` throws `401 Unauthorized`. Client-supplied `dto.resolvedBy` is ignored.
- All `RETURNING` subqueries qualify `public.admin_complaints.branch_id` and `public.admin_complaints.library_id`.
- Anonymous rows hide `member_id`/`student_name`/`student_phone` in writes, reads, search SQL, and audit logs.

## 8. Database Schema & Migrations (Live PG Parity)
- Owner table: `public.admin_complaints` (`TENANT_DB`).
- Live PG columns match entity 100%; enums `admin_complaints_status_enum` and `admin_complaints_priority_enum` match 100% with explicit SQL casts.
- Applied migrations `1796500000004` & `1796600000003` untouched (Rule 24).
- Shared tables written in-transaction: `public.audit_logs`, `public.outbox_events`. Read-only joins: `public.branches`, `public.libraries` (timezone).

## 9. Transactions, Locking & Idempotency
- Both mutations wrapped in `ds.transaction`; `updateStatus` locks rows via `FOR UPDATE OF c`.
- `POST` and `PATCH` enforce `IdempotencyInterceptor` (durable PostgreSQL-backed via `public.idempotency_keys` with SHA-256 payload fingerprinting & `409` mismatch protection).
- Live PG verified (`2026-12-20`, `library_os_master`): transactional anonymous `INSERT` → `RESOLVED UPDATE` (`rev=1`, `resolved_date`, `resolved_by`) → reopen `OPEN` (`rev=2`, clears `resolved_date`/`resolved_by`) → `audit_logs` → `outbox_events` → `ROLLBACK` (`2` existing rows untouched).

## 10. Validation & Error Handling
- `class-validator` (`whitelist: true`, `forbidNonWhitelisted: true`) aligned to live PG column lengths.
- Maps `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500` without raw SQL/stack leakage.

## 11. Pagination, Search & RAG Projection
- Server-side filters (`branchId`, `status`, `priority`, `escalated`, `search`), `ESCAPE '\\'` LIKE escaping, anonymous-safe search guard.
- Deterministic `ORDER BY c.created_at DESC, c.id DESC`. Limit capped at `100`.
- `?format=rag` redacts `studentName`, `studentPhone`, `memberId`, `resolvedBy`, and standard PII keys.

## 12. Business Rules & Timezone Handling
- `resolved_date` set via tenant `libraries.timezone` fallback `'Asia/Kolkata'` on `RESOLVED`; cleared to `NULL` (along with `resolved_by`) on reopen (`OPEN`/`IN_PROGRESS`).

## 13. Events & Outbox Contracts
- `COMMUNICATION.COMPLAINT.SUBMITTED` and `COMMUNICATION.COMPLAINT.STATUS_UPDATED` (schema v1, `status: 'PENDING'`, parameterized via `ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION`).
- Registered at `src/core/event-registry.constants.ts:206-207`; host BullMQ/Redis relay worker pending (`REDIS_ENABLED=false`).

## 14. Caching, Jobs & Queues
- None owned locally in this module. BullMQ/Redis outbox relay is a host concern.

## 15. Localization (i18n EN / HI Roman Hinglish)
- `complaints-locales/en/` & `hi/`: `6` error keys and `3` message keys, exact key parity, Roman Hinglish in `hi/` (zero Devanagari).

## 16. Core Contract Slots (7 / 7)
- Declared in `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`.

## 17. Rule 0I Decomposition Check
- 15 non-test, non-migration, non-stub `.ts` source files (within Rule 0I target `5-20`).
- Single entity lifecycle (`admin_complaints`) mapped 1:1 to frontend route `/admin/admin_communication/communication_complaints`.

## 18. Rule 75 Line-Count Compliance
- Zero `ARCHITECTURE-EXCEPTION` comments; every `.ts` file is within its Rule 75 ceiling.

## 19. Dependency & Isolation Audit
- Zero sibling imports, zero relative parent imports, zero DTO barrels, zero `forRoot`/`forRootAsync`.

## 20. Test Fixtures & Harness
- 8 canonical states in `complaints-tests/fixtures/` + standalone harness + deterministic seed + compiled unit suite.

## 21. Verification Evidence Summary
- Verified via strict `tsc`, compiled unit suite, live PostgreSQL `BEGIN ... ROLLBACK`, static hygiene scan, and `npm run test:sql-parity`.

## 22. Open Risks / Host Follow-Ups
- See `AI_REPAIR_SCOPE.md` Section 3 (domain-root dependencies doc, global filter forwarding, BullMQ relay, partial index migration, CI scanners). `COMMUNICATION.COMPLAINT.*` events are already registered at `src/core/event-registry.constants.ts:206-207`, and `IdempotencyInterceptor` is durable PG-backed via `public.idempotency_keys`.
- **1.3.0 Re-Open Fixes (2026-12-20):** Added `ParseUUIDPipe` on `PATCH :id/status`; added `ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`.
