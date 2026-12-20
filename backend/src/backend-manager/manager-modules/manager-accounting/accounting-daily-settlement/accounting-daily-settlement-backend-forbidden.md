# Manager accounting-daily-settlement Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-modules (`accounting-expenses`, `accounting-seat-gap-report`).**
   Consequence: Breaks autonomous sub-module isolation and ZIP portability.
   Rule: `0A.2` items 4 & 7, Gate 3.

2. **Never let client-supplied `dto.managerId` or `dto.branchId` override verified JWT `actorId` or `branchId`.**
   Consequence: Cross-branch data access or manager impersonation in audit logs and `admin_daily_settlements.manager_id` (P0 security breach).
   Rule: `0G`, `15`, `83`.

3. **Never overwrite an already `APPROVED` settlement row in `settleShift`.**
   Consequence: Corrupts financially reconciled and approved branch handover records.
   Rule: `41`, `119`.

4. **Never pass uncast status strings or legacy aliases directly against PostgreSQL `admin_daily_settlements_status_enum`.**
   Consequence: Runtime PostgreSQL error `invalid input value for enum admin_daily_settlements_status_enum` (500 crash).
   Rule: `95`.

5. **Never cast `SUM(...)::int` for monetary minor-unit totals.**
   Consequence: Silent or crashing `int32` overflow once totals exceed `2,147,483,647` paise.
   Rule: `73`, `109`.

6. **Never create competing ORM entities or DDL migrations for `admin_daily_settlements` inside `backend-manager`.**
   Consequence: Violates single authoritative table ownership (`backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`).
   Rule: `39A`, `39B`.

7. **Never emit unregistered lowercase event strings or swallow DB errors as empty arrays/zeros.**
   Consequence: Breaks event registry validation and masks real database outages as fake zero cash/settlements.
   Rule: `50`, `36`.
