# Superadmin data-overview Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `superadmin`
- Domain: `superadmin-data`
- Submodule: `data-overview` (module class: `DataResiliencePostureModule`)
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-overview`
- Owned tables: None directly; read-only aggregate cockpit across `superadmin_data` tables plus **tracked sibling-write debt** into `superadmin_backup_operations_records` (`POST /quick-backup`) and `superadmin_restore_operations_records` (`POST /restore-drill`).

## 2. Purpose & Business Capability
Provides the Superadmin Data Overview cockpit: DR posture, overview KPIs, RPO/RTO compliance gauges, recent cross-operation activity feed, PostgreSQL storage breakdown, quick-backup enqueue command, and sandbox restore verification drill.

## 3. Consumer Parity (Frontend Read-Only)
Aligned with `frontend/src/app/frontend_superadmin/superadmin_data/data_overview/config/superadmin_data_overview.url_config.ts` (`/api/v1/superadmin/data/overview/*`) and `schemas/superadmin_data_overview.schemas.ts`.

## 4. Architecture & Layering
- `posture-controllers/`: `SuperadminDataResilienceController` (query) and `SuperadminDataResilienceCommandController` (command), no SQL.
- `posture-services/`: RBAC enforcement, Zod validation, orchestration.
- `posture-dto/`: strict Zod schemas (`QuickBackupRequestSchema`, `DataResilienceFormatSchema`).
- `posture-types/`: shared TypeScript interfaces.
- `posture-repositories/`: split `ReadRepository`, write `Repository`, and pure helpers (`-helpers.ts`).
- `data-resilience-posture-mappers/`: RAG projection mapper.
- `posture-exceptions/`: structured `{ errorCode, messageKey, message }` exceptions (`400`, `403`, `409`, `500`).
- `overview-locales/`: EN + HI Roman Hinglish catalogs.

## 5. Authentication & Authorization
Protected by `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`), and fine-grained `assertSuperadminActor` checks: `superadmin.data_resilience.view` and `superadmin.data_resilience.manage`.

## 6. Idempotency & Response Envelope
Both controllers bind `SuperadminResponseInterceptor`; command controller binds `SuperadminIdempotencyInterceptor` at class level.

## 7. Input Validation & Boundary Rules
Strict Zod schemas reject unknown body keys, invalid `snapshotName`/`reason` lengths, unsupported `backupType`/`encryptionMode`, and invalid `?format=` values (`400 Bad Request`).

## 8. Posture & DR Score Calculation
`computeOverviewMetrics` computes `platformDrScore` from real backup snapshot counts, schedules, RPO compliance (`snapshotsCnt > 0 && rpoMinutes <= 60`), failed backups, and failed drills.

## 9. RPO/RTO Honesty & Baseline Disclosures
- When no backup exists (`latest_backup_at IS NULL`), `rpoStatus` is honestly reported as `BREACHED` (not `COMPLIANT`).
- When no restore drill exists (`total_drills === 0`), `lastDrillPassRate` is `0` (not fabricated `100`).
- `rtoMinutes: 60` and `multiRegionReplicaHealthy: true` remain static baseline values pending real replica-lag/failover telemetry integration.

## 10. Activity Feed Semantics
Merges up to 10 recent rows per table (backup, restore, export, import, archive) with deterministic `ORDER BY ... DESC, id DESC` tie-breakers and `to_regclass` existence guards. Rows with missing/invalid timestamps are skipped instead of fabricating `new Date()`.

## 11. Storage Breakdown
Aggregates `pg_total_relation_size(relid)` from `pg_stat_user_tables` into 4 buckets: Core & Tenant Tables, Audit & Telemetry Logs, Backups & Archives, Import & Export Staging.

## 12. Quick Backup Command & Soft-Delete Protection
Persists `status = 'QUEUED'` with `ON CONFLICT (id) DO UPDATE ... WHERE deleted_at IS NULL` so soft-deleted rows can never be resurrected (`409 Conflict`).

## 13. Restore Drill Scope
Verifies live PostgreSQL public relations (`pg_stat_user_tables`) and active `public.libraries` count, logs duration, and writes a `SANDBOX_DRILL` record. Does not execute a full binary snapshot restore.

## 14. Audit Logging & Transactional Outbox
Writes `public.audit_logs` (`resource_id` cast `$6::text`) and `public.outbox_events` (`DATA_OVERVIEW.QUICK_BACKUP.QUEUED`, `DATA_OVERVIEW.RESTORE_DRILL.EXECUTED`) inside the same DB transaction.

## 15. Error Handling & PG Code Mapping
`mapPgError` translates `23505 -> 409 Conflict` and `22P02 -> 400 Bad Request`; unexpected DB errors fail closed with `500 Internal Server Error`.

## 16. Localization (EN/HI)
All error/message keys match across `overview-locales/en/` and `overview-locales/hi/` (Roman Hinglish, zero Devanagari).

## 17. RAG Format Support
`GET /` accepts `?format=json` (default) or `?format=rag`; unsupported formats return `400 Bad Request`.

## 18. Live Schema Alignment
Verified read-only against live PostgreSQL tables: `superadmin_backup_operations_records`, `superadmin_restore_operations_records`, `superadmin_export_management_jobs`, `superadmin_import_migration_batches`, `superadmin_data_archival_policies_records`, and `libraries`.

## 19. Folder Prefix Hygiene Note
Existing folders carry mixed prefixes (`overview-locales/`, `overview-tests/`, `data-resilience-posture-mappers/`, `posture-*`). Preserved to avoid breaking module/external paths; documented as Rule 0H follow-up.

## 20. Open Host/Shared & Debt Items
- Host `src/core/event-registry.constants.ts` does not yet register `DATA_OVERVIEW.*`.
- Sibling-table direct writes in `queueQuickBackupAsync` and `runRestoreDrillAsync` tracked as `P0-OWN` follow-up debt.
- Replica health / failover telemetry table and real backup restore worker not yet provisioned.

## 21. Test Coverage
- 2 unit test suites (`superadmin-data-resilience-overview-contract.test.ts`, `superadmin-data-resilience-posture.spec.ts`).
- 1 live read-only PostgreSQL integration test (`superadmin-data-resilience-pg.integration.test.ts`).

## 22. Dependency Budget
7/7 consumed host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`). Zero sibling module imports.
