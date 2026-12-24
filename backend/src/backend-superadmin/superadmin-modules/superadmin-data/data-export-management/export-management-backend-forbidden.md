# Superadmin data-export-management Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules from `data-export-management`.**
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never mark an export job `READY` without durable artifact reference, checksum, and storage verification.**
   Rule: Gate 1.03, fail-closed safety.

3. **Never re-introduce ignored password fields (e.g., `encryptionPassword`) without a real encryption engine — `.strict()` DTO validation must reject unknown fields (`400`).**
   Rule: Gate 4.17, secrets hygiene.

4. **Never accept a `BRANCH` export whose `branchId` does not belong to the requested `libraryId`.**
   Rule: Gate 4.15/16, tenant isolation.

5. **Never drop `EXPORT.JOB.CANCELLED` outbox emission inside `cancelAsync` or bypass the atomic `status IN ('QUEUED', 'PROCESSING')` guard.**
   Rule: Gate 6.22, concurrency safety.

6. **Never drop `SuperadminResponseInterceptor` or `SuperadminIdempotencyInterceptor` from the command controller or `SuperadminResponseInterceptor` from the query controller.**
   Rule: 103, Gate 3.

7. **Never add soft-delete (`deleted_at`) to immutable export job logs or add inline `CREATE TABLE IF NOT EXISTS` in repositories.**
   Rule: 18, 24.
