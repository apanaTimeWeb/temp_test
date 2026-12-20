---
feature: "admin-communication-notices"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "communication-notices-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "AUDITED_AND_VERIFIED_MODULE_SCOPED"
portability_score: "MODULE_SCOPED_PASS (host/env follow-ups tracked in AI_REPAIR_SCOPE.md)"
---

# Admin communication-notices Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope:** 5 HTTP routes under `/api/v1/admin/communication/notices`; `AdminCommunicationNoticesService`; concern-split repositories (`read`, `write`, facade); owned table `public.admin_notices`.
- **Non-Scope / Delegated:** Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant extraction (`AdminTenantScope`), idempotency interceptor, global exception filter, BullMQ outbox relay & channel providers live in `admin-core/` or `src/core/`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-notices.module.ts` | module | NestJS module registration |
| `notices-constants/admin-communication-notices.constants.ts` | constants | Priority/channel enums, Rule 50 events, messages, error codes |
| `notices-controllers/admin-communication-notices-command.controller.ts` | controller | 4 mutation routes (`POST`, `PATCH`, `POST :id/broadcast`, `DELETE`) |
| `notices-controllers/admin-communication-notices-query.controller.ts` | controller | 1 query route (`GET`) with `?format=rag` |
| `notices-domain/admin-communication-notices.domain.ts` | domain | Pure domain types |
| `notices-dto/admin-communication-notices.dto.ts` | dto | Create, Update, ListQuery DTOs (`YYYY-MM-DD`, array bounds) |
| `notices-exceptions/admin-communication-notices.exceptions.ts` | exception | Typed exceptions with `messageKey` & `validationErrors` |
| `notices-mappers/admin-communication-notices.mapper.ts` | mapper | Safe local `DATE` formatter, `isValidCalendarDate`, `escapeLikePattern` |
| `notices-mappers/admin-communication-notices-rag.mapper.ts` | mapper | `?format=rag` projection with PII stripping |
| `notices-repositories/admin-communication-notices-notice.entity.ts` | entity | TypeORM entity for `public.admin_notices` |
| `notices-repositories/admin-communication-notices-read.repository.ts` | repository | Tenant-tz `activeOnly`, `ESCAPE '\\'`, `FOR UPDATE OF n`, recipient count |
| `notices-repositories/admin-communication-notices-write.repository.ts` | repository | Qualified `RETURNING` writes, `audit_logs`, `outbox_events` |
| `notices-repositories/admin-communication-notices.repository.ts` | repository | Thin injectable facade |
| `notices-services/admin-communication-notices.service.ts` | service | Orchestration + validation + atomic audit/outbox |
| `notices-types/admin-communication-notices.types.ts` | types | Internal SQL row, filter, write, broadcast, audit, outbox types |
| `notices-migrations/1796500000005-...` | migration | Registered initial migration (untouched, Rule 24) |
| `contracts/core-contracts.stub.ts` | contract | 7/7 host contract slots |

## 3. Controller & Endpoint Inventory
| Controller | Verb | Path | Guards | Roles | Idempotency |
|---|---|---|---|---|---|
| `QueryController.listNotices` | `GET` | `/api/v1/admin/communication/notices` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `CommandController.createNotice` | `POST` | `/api/v1/admin/communication/notices` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.updateNotice` | `PATCH` | `/api/v1/admin/communication/notices/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.broadcastNotice` | `POST` | `/api/v1/admin/communication/notices/:id/broadcast` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.deleteNotice` | `DELETE` | `/api/v1/admin/communication/notices/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Naturally idempotent |

## 4. Frozen API Contract
See `communication-notices-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_communication/communication_notices/` (`url_config.ts`, `api.ts`, `Schema.ts`, `_features.md`):
- Endpoints: 5/5 frontend routes match backend routes exactly.
- Response fields: all 10 frontend Zod fields (`id`, `branchId`, `branchName`, `title`, `message`, `priority`, `channels`, `createdAt`, `validTill`) plus broadcast summary match.

## 6. Query & Mutation Flow / Key Sequences
- Reads: Controller -> `Service` -> `Repository` -> `read.repository.ts` -> PostgreSQL (`library_id` + optional `branch_id` + tenant-tz `activeOnly` + `deleted_at IS NULL`).
- Mutations: Controller (`IdempotencyInterceptor` on `POST`/`PATCH`) -> `Service` -> `ds.transaction` -> `branchBelongsToLibrary` / `FOR UPDATE OF n` -> `write.repository.ts` -> `audit_logs` + `outbox_events`.

## 7. Security, Multi-Tenancy & RBAC
- Authoritative `libraryId` and `actorId` come from verified JWT (`AdminTenantScope`). `x-library-id` is optional hint only.
- Missing/invalid `actorId` throws `401 Unauthorized`.
- All `RETURNING` subqueries qualify `public.admin_notices.branch_id` and `public.admin_notices.library_id`.

## 8. Database Schema & Migrations (Live PG Parity)
- Owner table: `public.admin_notices` (`TENANT_DB`). Live PG columns and `admin_notices_priority_enum` match entity 100%; `public.admin_members.status` cast to `admin_members_status_enum`.
- Applied migration `1796500000005` untouched (Rule 24).
- Shared tables written in-transaction: `public.audit_logs`, `public.outbox_events`. Read-only joins/counts: `public.branches`, `public.libraries`, `public.admin_members`.

## 9. Transactions, Locking & Idempotency
- All 4 mutations wrapped in `ds.transaction` with `FOR UPDATE OF n` on update/broadcast/delete.
- `POST`, `PATCH`, and `POST :id/broadcast` enforce `IdempotencyInterceptor` (durable PG `public.idempotency_keys`); `DELETE` is naturally idempotent.
- Live PG verified (`2026-12-20`, `library_os_master`): transactional `INSERT` → `UPDATE (rev=1)` → `BROADCAST (rev=2)` → `SOFT DELETE` → `audit_logs` → `outbox_events` → `ROLLBACK` (`3` existing rows untouched).

## 10. Validation & Error Handling
- `class-validator` (`whitelist: true`, `forbidNonWhitelisted: true`), strict `YYYY-MM-DD` + real calendar-date check, channel allowlist (`WHATSAPP|EMAIL|SMS|PUSH|IN_APP`), empty update patch rejection.
- Maps `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500`.

## 11. Pagination, Search & RAG Projection
- `ESCAPE '\\'` LIKE escaping across `title`, `message`, `b.name`; deterministic `ORDER BY n.created_at DESC, n.id DESC`; limit capped at `100`; `?format=rag` supported.

## 12. Business Rules & Timezone Handling
- `activeOnly=true` uses tenant `libraries.timezone` (fallback `'Asia/Kolkata'`).
- `formatNoticeDateOnly` uses local `getFullYear()/getMonth()/getDate()` on `pg` `DATE` objects to avoid `String(date)` corruption or IST->UTC day shift.

## 13. Events & Outbox Contracts
- `COMMUNICATION.NOTICE.{CREATED,UPDATED,BROADCASTED,DELETED}` (schema v1, `status: 'PENDING'`).

## 14. Caching, Jobs & Queues
- None owned locally. External broadcast delivery is delegated to outbox relay consumer.

## 15. Localization (i18n EN / HI Roman Hinglish)
- `notices-locales/en/` & `hi/`: `6` error keys and `5` message keys, exact key parity, Roman Hinglish in `hi/` (zero Devanagari).

## 16. Core Contract Slots (7 / 7)
- Declared in `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`.

## 17. Rule 0I Decomposition Check
- 15 non-test, non-migration, non-stub `.ts` source files (within Rule 0I target `5-20`).
- Single entity lifecycle (`admin_notices`) mapped 1:1 to frontend route `/admin/admin_communication/communication_notices`.

## 18. Rule 75 Line-Count Compliance
- Zero `ARCHITECTURE-EXCEPTION` comments; every `.ts` file within its Rule 75 ceiling.

## 19. Dependency & Isolation Audit
- Zero sibling imports, zero relative parent imports, zero DTO barrels, zero `forRoot`/`forRootAsync`.

## 20. Test Fixtures & Harness
- 8 canonical states + standalone harness + deterministic seed + compiled unit suite.

## 21. Verification Evidence Summary
- Verified via strict `tsc`, compiled unit suite, live PostgreSQL `BEGIN ... ROLLBACK`, static hygiene scan, and `npm run test:sql-parity`.

## 22. Open Risks / Host Follow-Ups
- See `AI_REPAIR_SCOPE.md` Section 3.
