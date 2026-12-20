# Superadmin data-overview Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the `@Module` of sibling sub-modules from `data-overview`.**
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-data/common/`, `superadmin-data/shared/`, or loose business files at the `superadmin-data` root.**
   Rule: 0A.2 item 3, Critical Structure Gate.

3. **Never call repositories directly from controllers; only services of `data-overview` may call them.**
   Rule: 7, 8, 89.

4. **Never place SQL, ORM query builders, or `new Map()` business state inside service or controller classes.**
   Rule: 7, 29, 89.

5. **Never read the acting user, role, or `libraryId` used for authorization from request body/query; always use the verified actor from `SuperadminJwtAuthGuard` and `SuperadminRolesGuard`.**
   Rule: 0G, 83.

6. **Never resurrect soft-deleted backup records via `ON CONFLICT ... SET deleted_at = NULL`.**
   Always guard updates with `WHERE ... deleted_at IS NULL` and return `409 Conflict` when absent.

7. **Never fabricate `new Date()` for missing activity timestamps, `100%` drill pass rate with zero drills, or `COMPLIANT` RPO with zero backups.**
   Rule: Gate 1 checkpoint 03/04.

8. **Never add new direct writes into sibling-owned tables.**
   Existing writes to `superadmin_backup_operations_records` and `superadmin_restore_operations_records` are frozen legacy debt tracked in `BACKEND_RULE_CHECKLIST.md` (`P0-OWN`).
