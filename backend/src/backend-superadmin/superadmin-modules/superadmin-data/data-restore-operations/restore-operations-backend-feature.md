# Superadmin data-restore-operations Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `superadmin`
- Domain: `superadmin-data`
- Submodule: `data-restore-operations`
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`
- Owns tables: `public.superadmin_restore_operations_records` (live operational); `public.superadmin_restore_executions` and `public.superadmin_restore_drills` (conditional candidate metadata, write-blocked by trigger).
- Read-only references: `public.superadmin_backup_operations_records`, `public.libraries` (`deleted_at IS NULL`).
- Tracked sibling-write debt: `markChecksumVerifiedAsync` updates `public.superadmin_backup_operations_records.verification_status`.

## 2. Purpose & Business Capability
Lists available backup snapshots, records restore execution requests (`PENDING_VERIFICATION`), queues sandbox disaster recovery drills, marks snapshot checksum verification, and serves overview KPIs.

## 3. Consumer Parity (Frontend Read-Only)
Aligned with `frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config.ts` (`/api/v1/superadmin/data/restore-operations/*`) and `schemas/superadmin_data_restore_operations.schemas.ts`.

## 4. Architecture & Layering
- `operations-controllers/`: thin HTTP boundaries (`CommandController`, `QueryController`), no SQL.
- `operations-services/`: RBAC enforcement, Zod checks, active library validation, orchestration.
- `operations-dto/`: strict Zod schemas (`RestoreRequestSchema`, `SandboxDrillRequestSchema`, `RestoreFormatSchema`).
- `operations-types/`: shared TypeScript interfaces and row shapes.
- `operations-mappers/`: `SuperadminRestoreOperationsRagMapper`.
- `operations-repositories/`: split `ReadRepository`, `StoreRepository`, helpers (`-helpers.ts`), conditional tenant execution reader, and 2 candidate entities.
- `operations-exceptions/`: structured `{ errorCode, messageKey, message }` exceptions (`400`, `403`, `404`, `409`, `500`).
- `operations-locales/`: EN + HI Roman Hinglish catalogs.

## 5. Authentication & Authorization
Protected by `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`), and `assertSuperadminActor` (`superadmin.restore.view` / `superadmin.restore.execute`).

## 6. Idempotency & Response Envelope
Both controllers bind `SuperadminResponseInterceptor`; command controller binds `SuperadminIdempotencyInterceptor` at class level.

## 7. Input Validation & Boundary Rules
Strict Zod schemas reject unknown properties, non-UUID IDs, mismatched `targetLibraryId`/`targetTenantId`, missing `CONFIRM-RESTORE` confirmation when `targetType` is supplied, and invalid `?format=` or `?tenantId=` query parameters.

## 8. Target Library Verification
`executeRestore` and `executeSandboxDrill` verify `targetLibraryId` exists in `public.libraries` (`deleted_at IS NULL`) before writing (`404 RESTORE.OPERATIONS.LIBRARY_NOT_FOUND`).

## 9. Snapshot Listing & Soft-Delete Filtering
`listSnapshotsAsync` filters `b.deleted_at IS NULL`, `COALESCE(b.kind, 'EXECUTION') = 'EXECUTION'`, and joins `public.libraries` with `AND l.deleted_at IS NULL`. Deterministic ordering: `b.updated_at DESC, b.id DESC LIMIT 200`.

## 10. Checksum Verification Workflow
`markChecksumVerifiedAsync` updates matching non-deleted restore and backup rows atomically in a transaction, returns `404` when neither exists, and emits `RESTORE.SNAPSHOT.CHECKSUM_VERIFIED` without fabricating `'superadmin'` actor fallback.

## 11. Audit Logging & Transactional Outbox
All writes commit `public.audit_logs` (`resource_id` cast `$6::text`) and `public.outbox_events` (`RESTORE.OPERATION.REQUESTED`, `RESTORE.SANDBOX_DRILL.TRIGGERED`, `RESTORE.SNAPSHOT.CHECKSUM_VERIFIED`) inside `ds.transaction()`.

## 12. Deterministic Ordering & Bounds
All list queries include `, id DESC` tie-breakers and `LIMIT 200` (overview latest drill `LIMIT 1`).

## 13. Timestamp & Baseline Honesty
`toNullableIso` avoids fabricating `Date.now()` for corrupt retention timestamps. Static baseline fields kept for FE schema parity (`simulatedRtoMinutes: 5`, `tenantIsolationPass: true`, `tenantIsolationGuarantee: true`, `sandboxIsolationVerified: true`) pending real restore worker integration.

## 14. Error Handling & PG Code Mapping
`mapPgError` translates `23505 -> 409 Conflict` and `22P02 -> 400 Bad Request`; unexpected DB errors fail closed with `500 Internal Server Error`.

## 15. Localization (EN/HI)
All error and message keys exist in both `operations-locales/en/` and `operations-locales/hi/` (Roman Hinglish, zero Devanagari).

## 16. RAG Format Support
`GET /` accepts `?format=json` (default) or `?format=rag` projected through `SuperadminRestoreOperationsRagMapper`; unsupported formats return `400 Bad Request`.

## 17. Migrations & Schema Status
Live operational table created by `1796477500003` matches PostgreSQL columns (0 rows). Conditional migration `1796477500002` creates write-blocked candidate tables (0 rows).

## 18. Open Host/Shared & Debt Items
- Sibling-table write in `markChecksumVerifiedAsync` (`superadmin_backup_operations_records`) tracked as `P0-OWN` debt.
- Host `src/core/event-registry.constants.ts` does not yet register `RESTORE.*`.
- Real binary snapshot restore / sandbox isolation worker not yet provisioned (`bullmq` not installed).

## 19. Security & Isolation
Never takes authorization identity from request body/query; uses `resolveVerifiedSuperadminActor`. All SQL queries are parameterized.

## 20. Candidate Table Guardrails
Candidate tables `superadmin_restore_executions` and `superadmin_restore_drills` retain trigger guards (`ERRCODE = '55000'`); never activate without host approval.

## 21. Test Coverage
- 3 unit test suites (conditional resilience migration, tenant execution read, use-cases).
- 1 live read-only PostgreSQL integration test (`superadmin-restore-operations-pg.integration.test.ts`).

## 22. Dependency Budget
7/7 consumed host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`). Zero sibling module imports.
