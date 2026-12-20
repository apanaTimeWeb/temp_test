---
feature: "data-archive-retention"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "data-archival-retention-policy-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "NOT_CERTIFIED (shared/host gaps documented)"
---

# Superadmin data-archive-retention Backend Feature Map

## 1. Scope and Non-Scope
- **Path**: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/`
- **In-Scope**: 9 HTTP routes (5 command, 4 query) under `/api/v1/superadmin/data-archival/retention-policy` and `/api/v1/superadmin/data`.
- **In-Scope Permissions**: `superadmin.data_archival.view`, `superadmin.data_archival.manage`.
- **Owned Tables**: `public.superadmin_data_archival_policies_records`, `public.superadmin_retention_rules`, `public.superadmin_archive_records`, `public.superadmin_legal_holds`.
- **Non-Scope**: Host auth/guards, `CoreApiExceptionFilter`, `event-registry.constants.ts`, `SuperadminIdempotencyInterceptor`, frontend code.

## 2. Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `data-archival-retention-policy.module.ts` | module | Registers controllers, read/write repos, and service. |
| `contracts/core-contracts.stub.ts` | contract | Reserved structural stub (no ambient fabrications). |
| `contracts/required-core-contracts.json` | contract | Declares 7/7 core contracts and 4 emitted `DATA_ARCHIVAL.*` events. |
| `retention-policy-controllers/superadmin-data-archival-retention-policy-command.controller.ts` | controller | 5 mutating routes with guards, roles, response & idempotency interceptors, pipe, OpenAPI. |
| `retention-policy-controllers/superadmin-data-archival-retention-policy-query.controller.ts` | controller | 4 read routes with guards, roles, response interceptor, pipe, OpenAPI. |
| `retention-policy-dto/superadmin-data-archival-retention-policy.dto.ts` | dto | Zod schemas, allowlists, actor type, `formatZodIssues`. |
| `retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.ts` | exceptions | Structured `{ errorCode, messageKey, message }` exceptions (400/403/404/409/500). |
| `retention-policy-locales/{en,hi}/*.json` | locales | EN and Roman Hinglish error/message bundles (key parity). |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.ts` | helper | Shared types, column constants, `normalizeUuidOrNull`, `toIsoOrNull`, `hydrateRule`. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-row-mappers.ts` | mapper | Pure row mappers and PG error code extractor. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.ts` | repository | Strictly read-only fail-closed PG queries with deterministic tie-breakers. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-write.repository.ts` | repository | Transactional writes + `audit_logs`/`outbox_events`, no soft-delete resurrection. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-tenant-archive-read.repository.ts` | repository | Unregistered conditional single-tenant read projection. |
| `retention-policy-repositories/*.entity.ts` | entity | 3 conditional MASTER_DB entities (`archive_records`, `legal_holds`, `retention_rules`). |
| `retention-policy-services/superadmin-data-archival-retention-policy.service.ts` | service | RBAC, Zod validation, legal-hold guard, partial PATCH preservation. |
| `retention-policy-migrations/*.ts` | migration | `1796477500003` (conditional DDL) and `1796479600020` (drifted vs live PG — see Section 18). |

## 3. Controller & Endpoint Inventory
See `data-archival-retention-policy-backend-contract.md` for all 9 routes (5 command + 4 query).

## 4. Frozen API Contract
All 9 endpoints match `frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/config/superadmin_data_archive_retention.url_config.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `GET /api/v1/superadmin/data/retention/overview`: returns `totalArchivedRecords`, `totalArchivedCount`, `totalColdStorageBytes`, `activeRetentionRulesCount`, `activeLegalHoldsCount`, `legalHoldEnabled`.
- `GET /api/v1/superadmin/data/retention/rules`: returns `{ total, items }` matching `RetentionRuleResponseSchema`.
- `PATCH /api/v1/superadmin/data/retention/rules/:id`: accepts frontend payload and preserves omitted `legalHoldEnabled` / `purgeAfterDays`.
- `GET /api/v1/superadmin/data/archive/records`: supports `entityType`, `storageTier` filters (`ALL` or allowlisted enum).
- `POST /api/v1/superadmin/data/archive/records/:id/unarchive` and `/legal-hold`: return `{ success, recordId, ... }`.

## 6. Query & Mutation Flow
- Command: `HTTP -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> Pipe -> CommandController -> Service -> ReadRepository (guard lookup) -> WriteRepository (TX + audit_logs + outbox_events)`.
- Query: `HTTP -> Guards -> SuperadminResponseInterceptor -> Pipe -> QueryController -> Service -> ReadRepository -> PostgreSQL`.

## 7. Permissions, RBAC & Tenant Isolation
- Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Permissions: `superadmin.data_archival.view` (reads), `superadmin.data_archival.manage` (writes).
- Actor resolved strictly via `resolveVerifiedSuperadminActor(req)`.
- Single-tenant conditional reader (`TenantArchiveReadRepository`) validates UUID scope, DB identity, and exact `library_id`.

## 8. Data and State Architecture
- Live PG table `public.superadmin_data_archival_policies_records` uses typed columns (`archive_after_days`, `rule_id`, `record_id`, `legal_hold`, etc.).
- Conditional tables `superadmin_retention_rules`, `superadmin_archive_records`, `superadmin_legal_holds` exist in live PG (0 rows).
- Soft-delete policy: all reads filter `deleted_at IS NULL`; all writes include `WHERE ... deleted_at IS NULL` on `ON CONFLICT` and throw `404` instead of resurrecting deleted rows.

## 9. Repository Layer
- `ReadRepository`: strictly read-only, fail-closed, deterministic `ORDER BY ..., id DESC`, `LIMIT 200`.
- `WriteRepository`: transactional writes, PG `23505 -> 409`, `22P02 -> 400`, text `audit_logs.resource_id`, UUID `outbox_events.aggregate_id`.
- `TenantArchiveReadRepository`: unregistered conditional projection (never exposes `storage_ref`).

## 10. Caching Strategy
No Redis caching used inside this submodule.

## 11. Event Emitter & Consumer Registry
- Emits via `public.outbox_events`: `DATA_ARCHIVAL.POLICY.UPDATED`, `DATA_ARCHIVAL.RULE.SAVED`, `DATA_ARCHIVAL.RECORD.UNARCHIVED`, `DATA_ARCHIVAL.LEGAL_HOLD.UPDATED`.
- Consumes: none.

## 12. Background Jobs & Queue Tasks
None (`bullmq` is not installed in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency
- Class-level `SuperadminIdempotencyInterceptor` covers all 5 mutating routes.
- All writes run inside `dataSource.transaction(...)` when available.

## 14. Error & Exception Registry
- `DATA_ARCHIVAL.FORBIDDEN` (`403`)
- `DATA_ARCHIVAL.VALIDATION_FAILED` (`400`)
- `DATA_ARCHIVAL.LEGAL_HOLD.ACTIVE` (`400`)
- `DATA_ARCHIVAL.NOT_FOUND` (`404`)
- `DATA_ARCHIVAL.CONFLICT` (`409`)
- `DATA_ARCHIVAL.INTERNAL_ERROR` (`500`)

## 15. Security, PII & Audit Logging
- Every mutation writes `public.audit_logs` and `public.outbox_events` inside the same transaction.
- `audit_logs.resource_id` uses `$5::text` to preserve both UUID and non-UUID record IDs.
- RAG projection (`?format=rag`) exposes KPI/policy lines only (no tenant/user PII).

## 16. Approved Dependencies (7/7 Core Contracts)
`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`. Zero sibling imports.

## 17. File Responsibility Map
Every non-test TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:`.

## 18. Known Gaps & ADRs
- **ADR-001**: Uses `zod` schemas (project standard; `class-validator` not installed in `backend/package.json`).
- **Schema Drift (`1796479600020`)**: Historical migration defines `payload jsonb`, while live PG table uses typed columns. Left untouched to preserve migration history; flagged for host DB governance.
- **Host/Shared Gaps**: `DATA_ARCHIVAL.*` events not yet registered in `src/core/event-registry.constants.ts`; `CoreApiExceptionFilter` strips structured sub-codes; `SuperadminIdempotencyInterceptor` has RAM fallback map when actor UUID missing from `public.users`.
- **Missing Optional Folders**: `fixtures/`, `harness/`, `constants/`, `types/`, `domain/`, `mappers/` (row mappers live in `retention-policy-repositories/`).

## 19. Rule Compliance Highlights
- Rule 0I: non-test TS files = `17` (inside target `5–20`, no split required).
- Rule 75: all files checked against caps (`Controller <= 200`, `Service <= 300`, `Repository <= 200`, `Helper/Mapper/Exception <= 120`, `DTO <= 150`, `Module <= 100`).
- Zero relative imports, zero barrels, zero `console.*`, zero `process.env`, zero Devanagari in locales.

## 20. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit12.json`
- Tests: unit (`use-cases`, `conditional-resilience`, `tenant-archive-read`) + live read-only PG (`pg.integration`).
- SQL parity: `npm run test:sql-parity`.

## 21. Host Integration Guide
1. Keep module at `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/`.
2. Imported by `SuperadminDataModule`.
3. Register `DATA_ARCHIVAL.*` events in host `src/core/event-registry.constants.ts`.

## 22. Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-20 | Audit Fix | Split read/write repos + DTO + helpers + mappers, bound `SuperadminResponseInterceptor`, fixed soft-delete resurrection, silent catches, `hydrateRule` bug, `Math.max(1, ...)` fake count, released legal-hold counting, EN/HI locales, structured exceptions, live read-only PG test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static documentation. |
