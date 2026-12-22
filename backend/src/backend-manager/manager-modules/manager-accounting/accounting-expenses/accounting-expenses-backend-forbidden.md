# Manager accounting-expenses Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-modules (`accounting-daily-settlement`, `accounting-seat-gap-report`).**
   Consequence: Breaks autonomous sub-module isolation and ZIP portability.
   Rule: `0A.2` items 4 & 7, Gate 3.

2. **Never cast monetary `amount_minor` to `::double precision` / floats.**
   Consequence: Floating-point rounding errors corrupt financial totals and receipts.
   Rule: `73`, `109`.

3. **Never pass uncast mode/status strings or legacy aliases (`PAID`, `SETTLED`) directly to PostgreSQL enum columns.**
   Consequence: Runtime PG crash `invalid input value for enum admin_expenses_status_enum` / `admin_expenses_mode_enum`.
   Rule: `95`.

4. **Never link `categoryId` or `branchId` without verifying ownership inside the authenticated `libraryId`.**
   Consequence: Cross-tenant FK association or leakage (P0 security vulnerability).
   Rule: `0G`, `15`.

5. **Never hardcode `requested_by = 'Manager'` or ignore JWT `branchId` on delete/list/export/branch-context.**
   Consequence: Audit trail impersonation and cross-branch deletion/data exposure.
   Rule: `0G`, `30`, `83`.

6. **Never create competing ORM entities or DDL migrations for `admin_expenses` inside `backend-manager`.**
   Consequence: Violates single authoritative table ownership (`backend-admin/admin-modules/admin-accounting/accounting-expenses`).
   Rule: `39A`.

7. **Never use `Date.now()` for `voucher_no` generation or emit unregistered lowercase events.**
   Consequence: Concurrent duplicate voucher collisions and broken event registry validation.
   Rule: `41`, `50`.
