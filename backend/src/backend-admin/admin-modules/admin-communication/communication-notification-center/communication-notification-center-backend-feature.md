---
feature: "admin-communication-notification-center"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "communication-notification-center-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "AUDITED_AND_VERIFIED_MODULE_SCOPED"
portability_score: "MODULE_SCOPED_PASS (host/env follow-ups tracked in AI_REPAIR_SCOPE.md)"
---

# Admin communication-notification-center Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope:** 6 HTTP routes under `/api/v1/admin/communication/notifications`; `AdminCommunicationNotificationCenterService`; concern-split repositories (`read`, `write`, facade); owned tables `public.admin_notifications` and `public.admin_notification_reads` (per-user read/dismiss isolation).
- **Non-Scope / Delegated:** Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant extraction (`AdminTenantScope`), idempotency interceptor, global exception filter, BullMQ outbox relay, and `admin-navigation-shell.controller.ts` live in `admin-core/` or `src/core/`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-notification-center.module.ts` | module | NestJS module registration |
| `notification-center-constants/...constants.ts` | constants | Priority enum, Rule 50 events, messages, error codes |
| `notification-center-controllers/...command.controller.ts` | controller | 5 mutation routes (`POST`, `PATCH mark-all-read`, `PATCH :id/read`, `PATCH :id/unread`, `DELETE :id`) |
| `notification-center-controllers/...query.controller.ts` | controller | 1 query route (`GET`) with `?format=rag` |
| `notification-center-domain/...domain.ts` | domain | Pure domain types |
| `notification-center-dto/...dto.ts` | dto | Create, ListQuery, MarkAllReadQuery DTOs |
| `notification-center-exceptions/...exceptions.ts` | exception | Typed HTTP exceptions with `messageKey` & `validationErrors` |
| `notification-center-mappers/...mapper.ts` | mapper | Row->Domain, `escapeLikePattern`, `isSafeActionLink` |
| `notification-center-mappers/...rag.mapper.ts` | mapper | `?format=rag` projection with PII stripping |
| `notification-center-repositories/...entity.ts` | entity | TypeORM entity for `public.admin_notifications` |
| `notification-center-repositories/...read.repository.ts` | repository | Scoped list, `ESCAPE '\\'`, `FOR UPDATE OF n`, branch check |
| `notification-center-repositories/...write.repository.ts` | repository | Qualified `RETURNING` writes, `audit_logs`, `outbox_events` |
| `notification-center-repositories/...repository.ts` | repository | Thin injectable facade |
| `notification-center-services/...service.ts` | service | Orchestration + safe `actionLink` + atomic audit/outbox |
| `notification-center-types/...types.ts` | types | Internal SQL row, filter, write, audit, outbox types |
| `notification-center-migrations/1796500000006-...` | migration | Registered initial migration (untouched, Rule 24) |
| `contracts/core-contracts.stub.ts` | contract | 7/7 host contract slots |

## 3. Controller & Endpoint Inventory
| Controller | Verb | Path | Guards | Roles | Idempotency |
|---|---|---|---|---|---|
| `QueryController.listNotifications` | `GET` | `/api/v1/admin/communication/notifications` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `CommandController.createNotification` | `POST` | `/api/v1/admin/communication/notifications` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.markAllRead` | `PATCH` | `/api/v1/admin/communication/notifications/mark-all-read` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.markRead` | `PATCH` | `/api/v1/admin/communication/notifications/:id/read` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.markUnread` | `PATCH` | `/api/v1/admin/communication/notifications/:id/unread` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required |
| `CommandController.dismissNotification` | `DELETE` | `/api/v1/admin/communication/notifications/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Naturally idempotent |

## 4. Frozen API Contract
See `communication-notification-center-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_communication/communication_notification_center/` (`url_config.ts`, `api.ts`, `_features.md`):
- Endpoints: 4/4 frontend routes match backend routes (`POST` create preserved as backend-owned producer endpoint).
- Response fields: all 11 frontend fields (`id`, `branchId`, `branchName`, `title`, `message`, `category`, `priority`, `icon`, `actionLink`, `isRead`, `createdAt`) match.

## 6. Query & Mutation Flow / Key Sequences
- Reads: Controller -> `Service` -> `Repository` -> `read.repository.ts` -> PostgreSQL (`library_id` + optional `branch_id` + `deleted_at IS NULL`).
- Mutations: Controller (`IdempotencyInterceptor` on `POST`/`PATCH`) -> `Service` -> `ds.transaction` -> `branchBelongsToLibrary` / `FOR UPDATE OF n` -> `write.repository.ts` -> `audit_logs` + `outbox_events`.

## 7. Security, Multi-Tenancy & RBAC
- Authoritative `libraryId` and `actorId` come from verified JWT (`AdminTenantScope`). `x-library-id` is optional hint only.
- Missing/invalid `actorId` throws `401 Unauthorized`.
- `isSafeActionLink` blocks `javascript:`, `data:`, `vbscript:`, and `//` protocol-relative URLs.
- All `RETURNING` subqueries qualify `public.admin_notifications.branch_id` and `public.admin_notifications.library_id`.

## 8. Database Schema & Migrations (Live PG Parity)
- Owner tables: `public.admin_notifications` (`TENANT_DB`, 16 live cols incl. nullable `branch_id`, `source_notice_id`, `target_roles`) and `public.admin_notification_reads` (`9` live cols, `UQ_adm_notif_reads_notif_user`, `FK_adm_notif_reads_notif_id` `ON DELETE CASCADE`). `admin_notifications_priority_enum` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`). Applied migrations `1796500000006` and `1796600000138` untouched (Rule 24).
- `highOnly` filter uses bound enum array `ANY($N::public.admin_notifications_priority_enum[])` (`[AdminNotificationPriority.HIGH, AdminNotificationPriority.URGENT]`), and `createNotification` defaults to `AdminNotificationPriority.MEDIUM` (Rule 95).
- Shared tables written in-transaction: `public.audit_logs`, `public.outbox_events`. Read-only join: `public.branches`.

## 9. Transactions, Locking & Idempotency
- All 4 mutations wrapped in `ds.transaction` with `FOR UPDATE OF n` on single-row read/dismiss.
- `POST` and both `PATCH` routes enforce durable PostgreSQL-backed `IdempotencyInterceptor` (`public.idempotency_keys`); `DELETE` is naturally idempotent.

## 10. Validation & Error Handling
- `class-validator` (`whitelist: true`, `forbidNonWhitelisted: true`), strict `@IsIn(['true','false'])` on `unreadOnly`/`highOnly`, `@IsIn(['json','rag'])` on `format`, `AdminNotificationMarkAllReadQueryDto`.
- Maps `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500`.

## 11. Pagination, Search & RAG Projection
- `ESCAPE '\\'` LIKE escaping across `title`, `message`, `category`, `b.name`; deterministic `ORDER BY n.created_at DESC, n.id DESC`; limit capped at `100`; `?format=rag` supported.

## 12. Business Rules & Timezone Handling
- Timestamps stored as `timestamptz` and serialized as ISO-8601 UTC strings. No `DATE`-only columns.

## 13. Events & Outbox Contracts
- `COMMUNICATION.NOTIFICATION.{CREATED,READ,UNREAD,ALL_READ,DISMISSED}` (schema v1, `status: 'PENDING'`). Note: `UNREAD` registration in `src/core/event-registry.constants.ts` is tracked as a core follow-up.

## 14. Caching, Jobs & Queues
- None owned locally. BullMQ/Redis outbox relay is a host concern.

## 15. Localization (i18n EN / HI Roman Hinglish)
- `notification-center-locales/en/` & `hi/`: `6` error keys and `5` message keys, exact key parity, Roman Hinglish in `hi/` (zero Devanagari).

## 16. Core Contract Slots (7 / 7)
- Declared in `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`.

## 17. Rule 0I Decomposition Check
- 15 non-test, non-migration, non-stub `.ts` source files (within Rule 0I target `5-20`).
- Single entity lifecycle (`admin_notifications`) mapped 1:1 to frontend route `/admin/admin_communication/communication_notification_center`.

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
