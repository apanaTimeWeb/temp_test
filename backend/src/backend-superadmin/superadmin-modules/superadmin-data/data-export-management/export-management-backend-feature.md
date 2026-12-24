---
feature: "data-export-management"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "export-management-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "NOT_CERTIFIED (shared/host gaps documented)"
---

# Superadmin data-export-management Backend Feature Map

## 1. Scope and Non-Scope
- **Path**: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/`
- **In-Scope**: 9 HTTP routes (3 command, 6 query) under `superadmin/export/management` and `superadmin/data/exports`.
- **Permissions**: `superadmin.export.view`, `superadmin.export.create`, `superadmin.export.cancel`.
- **Owned Table**: `public.superadmin_export_management_jobs` (immutable job log, matches migrations `1796479600021` + `1796479600022` 1:1); unregistered conditional table `public.superadmin_export_jobs`.
- **Read-Only Same-DB Joins**: `public.libraries` (`deleted_at IS NULL`), `public.branches` (`deleted_at IS NULL`).
- **Non-Scope**: Host auth/guards, `CoreApiExceptionFilter`, `event-registry.constants.ts`, `SuperadminIdempotencyInterceptor`, frontend code.

## 2. Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `export-management.module.ts` | module | Registers query/command controllers, store repository, and service. |
| `contracts/core-contracts.stub.ts` | contract | Reserved structural placeholder. |
| `contracts/required-core-contracts.json` | contract | Declares 7/7 core contracts and 2 emitted `EXPORT.JOB.*` events. |
| `management-controllers/superadmin-export-management-command.controller.ts` | controller | 3 mutating routes with guards, roles, response & idempotency interceptors, pipe, OpenAPI. |
| `management-controllers/superadmin-export-management-query.controller.ts` | controller | 6 read routes with guards, roles, response interceptor, format validation, pipe, OpenAPI. |
| `management-domain/superadmin-export-management-metadata.domain.ts` | domain | Framework-free export metadata validator. |
| `management-dto/superadmin-export-management.dto.ts` | dto | Zod schemas, allowlists, actor type, `formatZodIssues`. |
| `management-exceptions/superadmin-export-management-exceptions.ts` | exceptions | Structured `{ errorCode, messageKey, message }` exceptions (400/403/404/409/500). |
| `management-locales/{en,hi}/*.json` | locales | EN and Roman Hinglish error/message bundles (key parity). |
| `management-mappers/superadmin-export-management-rag.mapper.ts` | mapper | Structured JSON RAG projection (`?format=rag`). |
| `management-repositories/superadmin-export-management-store-helpers.ts` | helper | Types, UUID helper, PG error code helper, row mapper. |
| `management-repositories/superadmin-export-management-read.repository.ts` | repository | Read-only PG queries (parallel count+rows, UTC `completedTodayCount`, `branchBelongsToLibraryAsync`, deterministic tie-breakers). |
| `management-repositories/superadmin-export-management-store.repository.ts` | repository | Transactional writes + `audit_logs` (`$4::text`) + `outbox_events` (`$4::uuid`) + read delegation. |
| `management-repositories/superadmin-export-management-export-job.entity.ts` | entity | Unregistered conditional MASTER_DB entity. |
| `management-services/superadmin-export-management.service.ts` | service | RBAC, Zod validation, branch ownership guard, fail-closed `QUEUED` jobs, download readiness check. |
| `management-migrations/*.ts` | migration | `1796477600002` (conditional DDL), `1796479600021` + `1796479600022` (live PG parity 100%). |

## 3. Controller & Endpoint Inventory
See `export-management-backend-contract.md` for all 9 routes.

## 4. Frozen API Contract
All 7 frontend-consumed endpoints match `frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/config/superadmin_data_export_management.url_config.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `GET /overview`: real UTC-today `completedTodayCount`, `activeJobsCount`, `totalStorageUsedBytes`, `totalExportsGenerated`.
- `GET /jobs`: `{ total, items }` normalized by `ExportJobResponseSchema`.
- `GET /tenants` & `GET /branches`: active non-deleted lookups with `totalBranches`/`recordCount`.
- `POST /trigger` / `POST /jobs/:id/cancel` / `GET /jobs/:id/download`: full parity with frontend `api.ts`.

## 6. Query & Mutation Flow
- Command: `HTTP -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> Pipe -> CommandController -> Service -> ReadRepository (branch ownership / job lookup) -> StoreRepository (TX + audit_logs + outbox_events)`.
- Query: `HTTP -> Guards -> SuperadminResponseInterceptor -> Pipe -> QueryController -> Service -> ReadRepository -> PostgreSQL`.

## 7. Permissions, RBAC & Tenant Isolation
- Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Permissions: `superadmin.export.view`, `superadmin.export.create`, `superadmin.export.cancel`.
- Cross-tenant branch mismatch rejected with `400 EXPORT.MANAGEMENT.BRANCH_TENANT_MISMATCH`.

## 8. Data and State Architecture
- Live PG table `public.superadmin_export_management_jobs` matches migrations `1796479600021` + `1796479600022` 100%.
- Immutable job log (no `deleted_at` column per Rule 18); `libraries`/`branches` joins filter `deleted_at IS NULL`.

## 9. Repository Layer
- `ReadRepository`: parameterized SQL, parallel count+rows (`Promise.all`), deterministic `ORDER BY ..., id DESC/ASC`, `LIMIT 200` on lookups, `date_trunc('day', NOW() AT TIME ZONE 'UTC')` for `completedTodayCount`.
- `StoreRepository`: transactional `saveAsync` + `cancelAsync`, `23505 -> 409`, `22P02 -> 400`, text `audit_logs.resource_id`, UUID `outbox_events.aggregate_id`.

## 10. Caching Strategy
No Redis caching used inside this submodule.

## 11. Event Emitter & Consumer Registry
- Emits via `public.outbox_events`: `EXPORT.JOB.QUEUED`, `EXPORT.JOB.CANCELLED`.
- Consumes: none.

## 12. Background Jobs & Queue Tasks
None (`bullmq` not installed in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency
- Class-level `SuperadminIdempotencyInterceptor` covers all 3 mutating routes.
- All writes execute inside `dataSource.transaction(...)` when available.
- Atomic status predicate `WHERE id = $1 AND status IN ('QUEUED', 'PROCESSING')` prevents double-cancel races.

## 14. Error & Exception Registry
- `EXPORT.MANAGEMENT.FORBIDDEN` (`403`)
- `EXPORT.MANAGEMENT.VALIDATION_FAILED` / `INVALID_FORMAT` / `BRANCH_TENANT_MISMATCH` (`400`)
- `EXPORT.MANAGEMENT.NOT_FOUND` (`404`)
- `EXPORT.MANAGEMENT.CONFLICT` / `CANNOT_CANCEL` / `ARTIFACT_NOT_READY` (`409`)
- `EXPORT.MANAGEMENT.INTERNAL_ERROR` (`500`)

## 15. Security, PII & Audit Logging
- `ExportJobRequestSchema` uses `.strict()` and rejects unknown/unimplemented fields (including legacy `encryptionPassword`) with `400`.
- Transactional `audit_logs` + `outbox_events` on both create and cancel.

## 16. Approved Dependencies (7/7 Core Contracts)
`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`. Zero sibling imports.

## 17. File Responsibility Map
Every non-test TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:`.

## 18. Known Gaps & ADRs
- **Export Formats**: Supports local `CSV` and `JSON` artifacts with SHA-256 checksums and CSV formula-injection neutralization. Unimplemented encrypted ZIP / SQL dump formats are rejected (`400`).
- **Host/Shared Gaps**: `EXPORT.JOB.*` events pending registration in `src/core/event-registry.constants.ts`; `CoreApiExceptionFilter` strips structured sub-codes; `SuperadminIdempotencyInterceptor` RAM fallback.
- **Missing Optional Folders**: `management-constants/`, `management-types/`, `management-tests/{fixtures,harness}/`.

## 19. Rule Compliance Highlights
- Rule 0I: non-test TS count `15` (excluding `core-contracts.stub.ts` and tests; inside target `5–20`, no split required).
- Rule 75: all files within caps after splitting `store.repository.ts` and `service.ts`.
- Zero sibling imports, zero barrels, zero `console.*`, zero `process.env`, zero Devanagari in locales.

## 20. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit14.json`
- Tests: `conditional-transfer`, `metadata`, `use-cases`, and `pg.integration`.
- SQL parity: `npm run test:sql-parity`.

## 21. Host Integration Guide
1. Keep module at `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/`.
2. Imported by `SuperadminDataModule`.
3. Register `EXPORT.JOB.*` events in host `src/core/event-registry.constants.ts`.

## 22. Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-20 | Audit Fix | Split 526L `store.repository.ts` + extracted DTOs, bound `SuperadminResponseInterceptor` & class-level idempotency, added `EXPORT.JOB.CANCELLED` outbox event, fixed UTC `completedTodayCount`, added branch-tenant ownership check, validated `?format=`, fixed `$4::text` audit `resource_id`, added tie-breakers + `Promise.all` + PG error mapping, EN/HI locales, structured exceptions, live read-only PG test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static documentation. |
