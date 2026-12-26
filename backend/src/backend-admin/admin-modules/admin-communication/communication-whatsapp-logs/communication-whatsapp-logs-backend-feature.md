---
feature: "admin-communication-whatsapp-logs"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "communication-whatsapp-logs-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "AUDITED_AND_VERIFIED_MODULE_SCOPED"
portability_score: "MODULE_SCOPED_PASS (host/env follow-ups tracked in AI_REPAIR_SCOPE.md)"
---

# Admin communication-whatsapp-logs Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope:** 3 HTTP routes under `/api/v1/admin/communication/whatsapp/logs`; `AdminCommunicationWhatsappLogsService`; concern-split repositories (`read`, `write`, facade); owned table `public.admin_whatsapp_logs`.
- **Non-Scope / Delegated:** Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant extraction (`AdminTenantScope`), idempotency interceptor, global exception filter, BullMQ outbox relay & WhatsApp providers live in `admin-core/` or `src/core/`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-whatsapp-logs.module.ts` | module | NestJS module registration |
| `whatsapp-logs-constants/...constants.ts` | constants | Delivery status enum, Rule 50 events, messages, error codes |
| `whatsapp-logs-controllers/...command.controller.ts` | controller | 2 mutation routes (`POST`, `PATCH :id/status`) |
| `whatsapp-logs-controllers/...query.controller.ts` | controller | 1 query route (`GET`) with `?format=rag` |
| `whatsapp-logs-domain/...domain.ts` | domain | Pure domain types |
| `whatsapp-logs-dto/...dto.ts` | dto | Create, Status, ListQuery DTOs (`YYYY-MM-DD`, `format` enum) |
| `whatsapp-logs-exceptions/...exceptions.ts` | exception | Typed HTTP exceptions with `messageKey` & `validationErrors` |
| `whatsapp-logs-mappers/...mapper.ts` | mapper | Row->Domain, `escapeLikePattern`, `isValidCalendarDate`, `maskPhoneForAudit` |
| `whatsapp-logs-mappers/...rag.mapper.ts` | mapper | `?format=rag` projection with strict PII/message redaction |
| `whatsapp-logs-repositories/...entity.ts` | entity | TypeORM entity for `public.admin_whatsapp_logs` |
| `whatsapp-logs-repositories/...read.repository.ts` | repository | Tenant-tz date filters, `ESCAPE '\\'`, `FOR UPDATE OF l`, branch check |
| `whatsapp-logs-repositories/...write.repository.ts` | repository | Qualified `RETURNING` writes, `audit_logs`, `outbox_events` |
| `whatsapp-logs-repositories/...repository.ts` | repository | Thin injectable facade |
| `whatsapp-logs-services/...service.ts` | service | Orchestration + date bounds + masked audit/outbox |
| `whatsapp-logs-types/...types.ts` | types | Internal SQL row, filter, write, audit, outbox types |
| `whatsapp-logs-migrations/1796500000007-...` | migration | Registered initial migration (untouched, Rule 24) |
| `contracts/core-contracts.stub.ts` | contract | 7/7 host contract slots |

## 3. Controller & Endpoint Inventory
| Controller | Verb | Path | Guards | Roles | Idempotency |
|---|---|---|---|---|---|
| `QueryController.listLogs` | `GET` | `/api/v1/admin/communication/whatsapp/logs` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `CommandController.createLog` | `POST` | `/api/v1/admin/communication/whatsapp/logs` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.updateStatus` | `PATCH` | `/api/v1/admin/communication/whatsapp/logs/:id/status` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |

## 4. Frozen API Contract
See `communication-whatsapp-logs-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_logs/` (`url_config.ts`, `api.ts`, `_features.md`):
- Endpoints: 2/2 frontend routes match backend routes (`POST` create preserved as producer endpoint).
- Response fields: all 14 frontend fields match (`id`, `branchId`, `branchName`, `studentName`, `recipientPhone`, `status`, `messageType`, `dispatchMode`, `messageContent`, `errorMessage`, `createdAt`, etc.).

## 6. Query & Mutation Flow / Key Sequences
- Reads: Controller -> `Service` -> `Repository` -> `read.repository.ts` -> PostgreSQL (`WITH tenant_tz` + `library_id` + optional `branch_id` + `deleted_at IS NULL`).
- Mutations: Controller (`IdempotencyInterceptor`) -> `Service` -> `ds.transaction` -> `branchBelongsToLibrary` / `FOR UPDATE OF l` -> `write.repository.ts` -> `audit_logs` + `outbox_events` (masked phone).

## 7. Security, Multi-Tenancy & RBAC
- Authoritative `libraryId` and `actorId` come from verified JWT (`AdminTenantScope`). `x-library-id` is optional hint only.
- Missing/invalid `actorId` throws `401 Unauthorized`.
- RAG projection strips `recipientPhone`, `studentName`, `memberId`, `messageContent`; audit/outbox mask phones (`***3210`).

## 8. Database Schema & Migrations (Live PG Parity)
- Owner table: `public.admin_whatsapp_logs` (`TENANT_DB`). Live PG `library_os_master` columns (16) and `admin_whatsapp_logs_status_enum` (`QUEUED`, `SENT`, `DELIVERED`, `READ`, `FAILED`) match entity 100%; 2 indexes present (`PK_d04f8f9f1c030d80b5ed9838e56`, `IDX_adm_wa_log_gym_status`) — no duplicate index found on live PG. Applied migrations `1796500000007` and `1796600000142` untouched (Rule 24).
- Forward-only status transitions: `QUEUED -> {SENT, FAILED}`, `SENT -> {DELIVERED, READ, FAILED}`, `DELIVERED -> {READ}`, `READ -> {}`, `FAILED -> {}`.
- `tenant_tz` CTE filters `lib.deleted_at IS NULL`; `createLog` defaults to `AdminWhatsappDeliveryStatus.QUEUED` (Rule 95); `CommandController.updateStatus` validates `:id` with `ParseUUIDPipe`.
- Shared tables written in-transaction: `public.audit_logs`, `public.outbox_events`. Read-only joins: `public.branches`, `public.admin_members`, `public.libraries` (timezone).

## 9. Transactions, Locking & Idempotency
- Both mutations wrapped in `ds.transaction` with `FOR UPDATE OF l` on status updates.
- `POST` and `PATCH :id/status` enforce durable PostgreSQL-backed `IdempotencyInterceptor` (`public.idempotency_keys`).

## 10. Validation & Error Handling
- Strict `YYYY-MM-DD` regex + `isValidCalendarDate` + `dateFrom <= dateTo`, `@IsIn(['json','rag'])` format, blank `recipientPhone` rejection.
- Maps `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500`.

## 11. Pagination, Search & RAG Projection
- `ESCAPE '\\'` LIKE escaping across `recipient_phone`, `message_content`, `message_type`, `m.name`, `b.name`; deterministic `ORDER BY l.created_at DESC, l.id DESC`; limit capped at `100`.

## 12. Business Rules & Timezone Handling
- `dateFrom`/`dateTo` evaluated in tenant `libraries.timezone` (fallback `'Asia/Kolkata'`) via inline `WITH tenant_tz AS (...)`.

## 13. Events & Outbox Contracts
- `COMMUNICATION.WHATSAPP_LOG.{DISPATCHED,STATUS_UPDATED}` (schema v1, `status: 'PENDING'`).

## 14. Caching, Jobs & Queues
- None owned locally. BullMQ/Redis outbox relay is a host concern.

## 15. Localization (i18n EN / HI Roman Hinglish)
- `whatsapp-logs-locales/en/` & `hi/`: `6` error keys and `3` message keys, exact key parity, Roman Hinglish in `hi/` (zero Devanagari).

## 16. Core Contract Slots (7 / 7)
- Declared in `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`.

## 17. Rule 0I Decomposition Check
- 15 non-test, non-migration, non-stub `.ts` source files (within Rule 0I target `5-20`).
- Single entity lifecycle (`admin_whatsapp_logs`) mapped 1:1 to frontend route `/admin/admin_communication/communication_whatsapp_logs`.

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
