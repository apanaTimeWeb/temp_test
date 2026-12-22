# Admin assets-register Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, helpers, or `@Module` from sibling or other-role sub-modules.**
   Consequence: Breaks Rule 0A.2 isolation and standalone repair guarantee.

2. **Never leave `RETURNING` subqueries unqualified (`b.library_id = library_id` or `b.id = branch_id`).**
   Consequence: PostgreSQL resolves unqualified names to inner table `b`, causing cross-tenant branch name leaks. Always qualify with `public.admin_assets.branch_id` and `public.admin_assets.library_id`.

3. **Never write `'NOT_APPLICABLE'` directly into PostgreSQL `admin_assets_amc_status_enum`.**
   Consequence: Live DB crashes with `22P02` (HTTP 500). Always pass through `toDbAmcStatus` (`'NOT_APPLICABLE' -> 'NONE'`) and `fromDbAmcStatus` (`'NONE' -> 'NOT_APPLICABLE'`).

4. **Never place SQL, ORM query builders, or RAM business state inside controllers or services.**
   Consequence: Bypasses Rule 7 repository concern-split, parameterization, and `ESCAPE '\\'` checks.

5. **Never accept client-spoofed `libraryId`, `actorId`, or `actorRole` from body/query/headers for authorization.**
   Consequence: P0 tenant-isolation or audit-identity spoofing vulnerability.

6. **Never emit event names as inline strings; use `ADMIN_ASSETS_REGISTER_EVENTS` (`ASSETS.REGISTER.*` Rule 50 format).**
   Consequence: Breaks outbox relay and event-registry contracts.

7. **Never mutate `public.admin_assets` without `FOR UPDATE OF a` (for updates/deletes), `public.audit_logs`, and `public.outbox_events` inside one transaction.**
   Consequence: Lost updates, missing audit trail, or dropped domain events.

8. **Never rewrite applied migration `1796500000003-AdminAssetsRegister-CreateTable.ts` (Rule 24).**
   Consequence: Breaks migration checksum/history across live environments; use forward migrations instead.

9. **Never return raw ORM entities, raw PostgreSQL errors, stack traces, or PII (`vendorContact`, `amcVendorContact`, `serialNumber`) in `?format=rag`.**
   Consequence: Contract drift, information disclosure, or RAG PII leakage.

10. **Never create barrel re-exports in DTO files or exceed Rule 75 line limits without documented approval.**
    Consequence: Breaks Rule 0H/07/75 maintainability rules.
