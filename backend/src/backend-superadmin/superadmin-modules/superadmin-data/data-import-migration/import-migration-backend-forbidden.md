# Superadmin data-import-migration Forbidden Operations & Guardrails

1. **No Sibling Module Coupling**: Never import sibling `@Module`, services, repositories, DTOs, or internal helpers from other submodules or domains.
2. **No Cross-Role Writes**: Never write to tenant-role business tables directly from this submodule; only write owned tables (`superadmin_import_migration_batches`, `superadmin_import_migration_errors`), `public.audit_logs`, and `public.outbox_events`.
3. **No Candidate Table Activation**: Never drop or bypass the write/truncate guard triggers on `superadmin_import_preflights`, `superadmin_import_batches`, or `superadmin_import_validation_issues` without host approval.
4. **No Fake Counts or Fabricated Success**: Never estimate row counts from file size bytes, never fabricate `new Date()` for missing DB timestamps, never fabricate `'superadmin'` actor IDs, and never convert DB failures into `0`, `[]`, or `{ success: true }`.
5. **No Cross-Tenant Commit**: Never commit a batch when supplied `libraryId`/`tenantId` disagrees with the stored batch's `library_id`.
6. **No Unvalidated Query Formats**: Never silently ignore unsupported `?format=` query values; only `json` and `rag` are accepted.
7. **No Unescaped CSV Cells**: Never bypass `escapeCsvCell` when exporting error messages or identifiers to CSV.
8. **No Silent Catch Blocks**: Never swallow PostgreSQL errors without rethrowing structured HTTP exceptions (`409` for `23505`, `400` for `22P02`, `500` otherwise).
9. **No DDL in Request Path**: Never run `CREATE`/`ALTER`/`DROP` inside controllers, services, or repositories.
10. **No Unauthorized Package or Host Edits**: Never edit `src/core/`, `superadmin-core/`, frontend files, or other submodules from within this unit scope.
