# Superadmin data-backup-operations Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules from `data-backup-operations`.**
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never report a triggered backup as `COMPLETED` before durable storage and checksum proof exist (always queue as `QUEUED`).**
   Rule: Gate 1.03, fail-closed safety.

3. **Never allow `updateSchedule` or `toggleSchedule` to mutate a record whose `kind !== 'SCHEDULE'`.**
   Rule: Gate 1.04, state integrity.

4. **Never resurrect soft-deleted rows via `ON CONFLICT ... DO UPDATE SET deleted_at = NULL`. Always guard with `WHERE ... deleted_at IS NULL`.**
   Rule: 29, data integrity.

5. **Never drop `SuperadminResponseInterceptor` or `SuperadminIdempotencyInterceptor` from `SuperadminBackupOperationsCommandController`, or `SuperadminResponseInterceptor` from `SuperadminBackupOperationsQueryController`.**
   Rule: 103, Gate 3.

6. **Never drop explicit `isActive` / `enabled` body handling on `PATCH /schedules/:id/toggle`.**
   Rule: 103, retry idempotency.

7. **Never leak `storage_ref` from `SuperadminBackupOperationsTenantSnapshotReadRepository` or add inline `CREATE TABLE IF NOT EXISTS` in repositories.**
   Rule: 24, PII/security isolation.

8. **Never rewrite historical migration `1796479600019` blindly; track its schema drift explicitly.**
   Rule: migration safety.
