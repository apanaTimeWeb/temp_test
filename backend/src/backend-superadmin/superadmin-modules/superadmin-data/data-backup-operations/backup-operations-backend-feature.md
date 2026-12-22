---
feature: "data-backup-operations"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "backup-operations-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "NOT_CERTIFIED (shared/host gaps documented)"
---

# Superadmin data-backup-operations Backend Feature Map

## 1. Scope and Non-Scope
- **Path**: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/`
- **In-Scope**: 7 HTTP routes (5 command, 2 query) under `superadmin/backup/operations` and `superadmin/data/backup-operations`.
- **Permissions**: `superadmin.backup.view`, `superadmin.backup.trigger`.
- **Owned Tables**: `public.superadmin_backup_operations_records` (also read by `data-overview`), conditional unregistered tables `superadmin_backup_schedules`, `superadmin_backup_executions`, `superadmin_backup_snapshots`.
- **Non-Scope**: Host auth/guards, `CoreApiExceptionFilter`, `event-registry.constants.ts`, `SuperadminIdempotencyInterceptor`, frontend code.

## 2. Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `backup-operations.module.ts` | module | Registers query/command controllers, store repository, and service. |
| `contracts/core-contracts.stub.ts` | contract | Reserved structural placeholder. |
| `contracts/required-core-contracts.json` | contract | Declares 7/7 core contracts and 4 emitted `BACKUP.*` events. |
| `operations-constants/superadmin-backup-operations-constants.ts` | constants | Route prefixes, permissions, scopes, statuses, frequencies, targets, ciphers, error codes. |
| `operations-controllers/superadmin-backup-operations-command.controller.ts` | controller | 5 mutating routes with guards, roles, response & idempotency interceptors, pipe, OpenAPI. |
| `operations-controllers/superadmin-backup-operations-query.controller.ts` | controller | 2 read routes with guards, roles, response interceptor, pipe, OpenAPI, RAG support. |
| `operations-dto/*.dto.ts` | dto | Request/response/filter/toggle/zod DTOs. |
| `operations-exceptions/superadmin-backup-operations-exceptions.ts` | exceptions | Structured `{ errorCode, messageKey, message }` exceptions (400/403/404/409/500). |
| `operations-locales/{en,hi}/*.json` | locales | EN and Roman Hinglish error/message bundles (key parity). |
| `operations-mappers/superadmin-backup-operations-rag.mapper.ts` | mapper | KPI/metadata markdown projection for `?format=rag`. |
| `operations-repositories/superadmin-backup-operations-store-helpers.ts` | helper | Types, column constants, `normalizeUuidOrNull`, `getPgErrorCode`, row mapper. |
| `operations-repositories/superadmin-backup-operations-store.repository.ts` | repository | Fail-closed PG repository (`ORDER BY updated_at DESC, id DESC LIMIT 200`, no soft-delete resurrection, transactional audit + outbox). |
| `operations-repositories/superadmin-backup-operations-tenant-snapshot-read.repository.ts` | repository | Unregistered conditional single-tenant snapshot read projection. |
| `operations-repositories/*.entity.ts` | entity | 3 conditional MASTER_DB entities (`execution`, `schedule`, `snapshot`). |
| `operations-services/superadmin-backup-operations.service.ts` | service | RBAC, Zod validation, fail-closed `QUEUED` trigger, `kind === 'SCHEDULE'` guards, idempotent toggle. |
| `operations-migrations/*.ts` | migration | `1796477500001` (conditional DDL) and `1796479600019` (drifted vs live PG — see Section 18). |

## 3. Controller & Endpoint Inventory
See `backup-operations-backend-contract.md` for all 7 routes.

## 4. Frozen API Contract
All 5 frontend-consumed endpoints match `frontend/src/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `GET /schedules` -> `{ total, items }` normalized by frontend `normalizeBackupSchedule`.
- `POST /schedules` / `PATCH /schedules/:id` -> returns schedule with `enabled`, `isActive`, `frequency`, `cronExpression`, `scope`, `storageTarget`, `retentionDays`, `encryptionStandard`.
- `PATCH /schedules/:id/toggle` -> accepts optional `{ isActive, enabled }` for idempotent retry safety.
- `POST /full-platform-backup` -> returns `{ ...created, snapshotId, estimatedCompletionTime }`.

## 6. Query & Mutation Flow
- Command: `HTTP -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> Pipe -> CommandController -> Service -> StoreRepository (TX + audit_logs + outbox_events)`.
- Query: `HTTP -> Guards -> SuperadminResponseInterceptor -> Pipe -> QueryController -> Service -> StoreRepository -> PostgreSQL`.

## 7. Permissions, RBAC & Tenant Isolation
- Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Permissions: `superadmin.backup.view`, `superadmin.backup.trigger`.
- `TENANT_SNAPSHOT` requires explicit `libraryId` UUID.
- `TenantSnapshotReadRepository` validates UUID scope, DB identity, and exact `library_id`.

## 8. Data and State Architecture
- Live PG table `public.superadmin_backup_operations_records` holds 42 typed columns (0 rows).
- Conditional tables `superadmin_backup_schedules`, `superadmin_backup_executions`, `superadmin_backup_snapshots` exist (0 rows).
- Soft-delete policy: reads filter `deleted_at IS NULL`; `ON CONFLICT` upserts guard `WHERE ... deleted_at IS NULL` and throw `404`.

## 9. Repository Layer
- `StoreRepository`: parameterized SQL, deterministic `ORDER BY updated_at DESC, id DESC LIMIT 200`, `23505 -> 409`, `22P02 -> 400`, text `audit_logs.resource_id`, UUID `outbox_events.aggregate_id`.

## 10. Caching Strategy
No Redis caching used inside this submodule.

## 11. Event Emitter & Consumer Registry
- Emits via `public.outbox_events`: `BACKUP.OPERATION.QUEUED`, `BACKUP.SCHEDULE.CREATED`, `BACKUP.SCHEDULE.UPDATED`, `BACKUP.SCHEDULE.TOGGLED`.
- Consumes: none.

## 12. Background Jobs & Queue Tasks
None (`bullmq` not installed in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency
- Class-level `SuperadminIdempotencyInterceptor` covers all 5 mutating routes.
- All writes execute inside `dataSource.transaction(...)` when available.
- `toggleSchedule` accepts explicit `{ isActive | enabled }` so retries never invert state.

## 14. Error & Exception Registry
- `BACKUP.OPERATIONS.FORBIDDEN` (`403`)
- `BACKUP.OPERATIONS.VALIDATION_FAILED` (`400`)
- `BACKUP.OPERATIONS.NOT_FOUND` (`404`)
- `BACKUP.OPERATIONS.CONFLICT` (`409`)
- `BACKUP.OPERATIONS.INTERNAL_ERROR` (`500`)

## 15. Security, PII & Audit Logging
- Every mutation writes `public.audit_logs` (`$5::text`) and `public.outbox_events` (`$4::uuid`) inside the same transaction.
- RAG output includes ID, scope, status, and timestamp only (no secrets/storage refs/PII).

## 16. Approved Dependencies (7/7 Core Contracts)
`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`. Zero sibling imports.

## 17. File Responsibility Map
Every non-test TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:`.

## 18. Known Gaps & ADRs
- **Schema Drift (`1796479600019`)**: Historical migration defines `payload jsonb`, while live PG table uses 42 typed columns. Untouched to preserve migration history.
- **Contract Placeholders**: `estimatedCompletionTime: '2 minutes'` on `full-platform-backup` and `nextRunTimestamp: 'Scheduled'` on active schedules are preserved for current frontend schema compatibility pending live scheduler/worker telemetry.
- **Host/Shared Gaps**: `BACKUP.*` events pending registration in `src/core/event-registry.constants.ts`; `CoreApiExceptionFilter` strips structured sub-codes; `SuperadminIdempotencyInterceptor` RAM fallback.
- **Missing Optional Folders**: `operations-domain/`, `operations-tests/{fixtures,harness}/`.
- **Re-export File**: `superadmin-backup-operations-backup-schedules-response.dto.ts` preserved for import compatibility.

## 19. Rule Compliance Highlights
- Rule 0I: non-test TS count checked during verification (`<= 25`).
- Rule 75: split `store.repository.ts` and `service.ts` cleanly; all files within caps.
- Zero sibling imports, zero `console.*`, zero `process.env`, zero Devanagari in locales.

## 20. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit13.json`
- Tests: `conditional-resilience`, `tenant-snapshot-read`, `use-cases`, and `pg.integration`.
- SQL parity: `npm run test:sql-parity`.

## 21. Host Integration Guide
1. Keep module at `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/`.
2. Imported by `SuperadminDataModule`.
3. Register `BACKUP.*` events in host `src/core/event-registry.constants.ts`.

## 22. Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-20 | Audit Fix | Split `store.repository.ts` & `service.ts`, bound `SuperadminResponseInterceptor`, fixed soft-delete resurrection, `kind === 'SCHEDULE'` guard, idempotent toggle body, 5-field cron validation, non-empty PATCH check, `$5::text` audit resource_id, `LIMIT 200` + tie-breaker, `409 ConflictException`, EN/HI locales, live read-only PG test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static documentation. |
