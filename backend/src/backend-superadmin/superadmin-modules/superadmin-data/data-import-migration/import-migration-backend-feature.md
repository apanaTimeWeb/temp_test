# Superadmin data-import-migration Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `superadmin`
- Domain: `superadmin-data`
- Submodule: `data-import-migration`
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`
- Owns tables: `public.superadmin_import_migration_batches`, `public.superadmin_import_migration_errors` (live operational); `public.superadmin_import_batches`, `public.superadmin_import_preflights`, `public.superadmin_import_validation_issues` (conditional candidate metadata, write-blocked by trigger).
- Read-only reference: `public.libraries` (`deleted_at IS NULL`).

## 2. Purpose & Business Capability
Provides superadmin pre-flight dry-run validation, batch commit, rollback tracking, overview metrics, tenant library listing, and formula-safe error CSV export for bulk data imports (`SEATS_LOCKERS_INVENTORY`, `PATRONS`, `CIRCULATION_HISTORY`, `FINES_FEES`, `MEMBERS`, `SEATS`, `BOOKS`).

## 3. Consumer Parity (Frontend Read-Only)
Aligned with `frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config.ts` (`/api/v1/superadmin/data/imports/*`) and `schemas/superadmin_data_import_migration.schemas.ts`.

## 4. Architecture & Layering
- `migration-controllers/`: HTTP boundaries only (`CommandController`, `QueryController`), no SQL or business logic.
- `migration-services/`: orchestration, RBAC assertions, cross-tenant checks, state guards.
- `migration-dto/`: strict Zod schemas (`ImportBatchSchema`, `ImportBatchCommitSchema`, `ImportBatchFilterSchema`, `ImportFormatSchema`).
- `migration-domain/`: pure row validation rules (`validateParsedRows`) and metadata count validation (`validateImportCounts`).
- `migration-repositories/`: split read (`ReadRepository`), write/transaction (`StoreRepository`), helpers (`store-helpers.ts`), conditional tenant batch reader (`tenant-batch-read.repository.ts`), and 3 unregistered candidate entities.
- `migration-mappers/`: RAG projection mapper (`SuperadminImportMigrationRagMapper`).
- `migration-exceptions/`: structured `{ errorCode, messageKey, message }` HTTP exceptions.
- `migration-locales/`: EN + Roman Hinglish HI message/error catalogs.

## 5. Authentication & Authorization
Protected by `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`), and fine-grained permission checks: `superadmin.import.view`, `superadmin.import.create`, `superadmin.import.commit`, `superadmin.import.rollback`.

## 6. Idempotency & Response Envelope
Both controllers bind `SuperadminResponseInterceptor`; command controller binds `SuperadminIdempotencyInterceptor` at class level.

## 7. Input Validation & Boundary Rules
Strict Zod schemas reject unknown properties, non-UUID IDs, mismatched `libraryId`/`tenantId`, negative amounts, invalid emails, and unsupported `?format=` query parameters.

## 8. Pre-flight Validation Rules
Validates rows purely in `validateParsedRows`: exact non-overlapping `validRows`, `invalidRows`, and `duplicateRows` counts. Detects missing patron/seat fields, invalid email syntax, negative/non-finite fine amounts, and duplicate identifiers within the batch.

## 9. Unparsed Binary Payloads
When neither `rows` nor `rowCount` is provided (for example binary `.xlsx`/`.mrc` uploads without client parsing), no fake row count is fabricated; `totalRows=0`, `validRows=0`, `canProceed=false`, and an `UNPARSED_PAYLOAD` warning issue is recorded. Server-side binary parser worker is not yet provisioned.

## 10. Commit State Machine & Integrity
Only `VALIDATED` batches with `failedRecords === 0` and without `ERROR` duplicate conflicts can transition to `COMPLETED`. Cross-tenant commit mismatch is rejected with `409 Conflict`. `imported_records` stays `0` while `VALIDATED` and is computed atomically on commit (`OVERWRITE` keeps duplicate rows; `SKIP` subtracts duplicates).

## 11. Rollback Semantics
Transitions `VALIDATED`, `COMMITTED`, or `COMPLETED` batches to `ROLLED_BACK`, recording the real prior status in `audit_logs.old_value`. Re-rolling back an already rolled-back batch returns `409 Conflict`.

## 12. Audit Logging & Transactional Outbox
Every mutation writes `public.audit_logs` (`resource_id` cast `$5::text`) and `public.outbox_events` (`IMPORT.BATCH.VALIDATED`, `IMPORT.BATCH.COMMITTED`, `IMPORT.BATCH.ROLLED_BACK`) inside the same DB transaction.

## 13. Pagination & Deterministic Ordering
`listAsync` runs `COUNT(*)` and data query via `Promise.all`, enforces `limit <= 100`, and sorts `b.created_at DESC, b.id DESC`. Error CSV sorts `created_at DESC, row_number ASC, id ASC` (`LIMIT 5000`). Libraries sort `name ASC, id ASC` (`LIMIT 200`).

## 14. CSV Formula-Injection Defense
`escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, tab, or CR with `'` and RFC-4180 escapes embedded quotes.

## 15. Timestamp & Identity Honesty
`toRequiredIso` throws on missing/corrupt `NOT NULL` timestamps instead of fabricating `new Date()`. `toNullableIso` preserves `null`. Audit log `actorId` never fabricates `'superadmin'`.

## 16. Error Handling & PG Code Mapping
`mapPgError` translates PostgreSQL `23505` -> `409 Conflict` and `22P02` -> `400 Bad Request`; unexpected DB errors fail closed with `500 Internal Server Error` and never return fake zeros or empty lists.

## 17. Localization (EN/HI)
All error and message keys exist in both `migration-locales/en/` and `migration-locales/hi/` (Roman Hinglish, zero Devanagari).

## 18. RAG Format Support
`GET /` and `GET /batches` accept `?format=json` (default) or `?format=rag`; any other value returns `400 Bad Request`.

## 19. Migrations & Schema Status
Operational tables created by `1796477600003` and extended additively by `1796479600023`. Live PostgreSQL schema matches typed columns (0 rows). Conditional migration `1796477600001` creates write-blocked candidate tables (0 rows).

## 20. Open Host/Shared Items
- Host `src/core/event-registry.constants.ts` does not yet register `IMPORT.BATCH.*`.
- Server-side binary `.xlsx`/`.mrc` parsing worker and real target-table data ingestion/rollback worker are not yet provisioned (batch metadata + snapshot IDs only).

## 21. Test Coverage
- 4 unit test suites (conditional transfer migration, metadata counts, tenant batch read, use-cases).
- 1 live read-only PostgreSQL integration test (`superadmin-import-migration-pg.integration.test.ts`).

## 22. Dependency Budget
7/7 consumed host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`). Zero sibling module imports.
