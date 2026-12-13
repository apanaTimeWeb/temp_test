# Superadmin import-migration Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (no siblings today) from import-migration.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: import-migration can no longer be compiled/repaired in isolation and a change in a sibling silently alters import-migration behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-import/common/`, `superadmin-import/shared/` or loose business files at the superadmin-import root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call superadmin-import-migration-read.repository.ts from controllers such as SuperadminImportMigrationCommandController; only services of import-migration may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside import-migration's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never drop the Idempotency-Key handling on POST /api/v1/superadmin/import/migration, POST /api/v1/superadmin/import/migration/validate, POST /api/v1/superadmin/import/migration/commit.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

7. **Never return ORM entities (`SuperadminImportMigrationImportBatchEntity`, `SuperadminImportMigrationImportPreflightEntity`, `SuperadminImportMigrationImportValidationIssueEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89

8. **Never add inline `CREATE TABLE IF NOT EXISTS` to repositories; schema changes belong in `import-migration-migrations/` (1 existing).**
   Consequence: Schema drift between environments and unreviewable DDL running at runtime.
   Rule: 24

9. **Never register or call the reserved adapters (`superadmin-import-migration-import-file-storage.adapter.ts`) as if implemented.**
   Consequence: They are STRUCTURAL_RESERVATION_ONLY; calling them would produce undefined runtime behaviour.
   Rule: 67, 113
