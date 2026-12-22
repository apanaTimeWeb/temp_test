# Admin accounting-financial-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`accounting-daily-settlement`, `accounting-expenses`, `accounting-seat-gap-report`, `finance-payments`, `finance-refunds`).**
   Consequence: Breaks standalone AI repairability and introduces cross-module coupling; only read-only same-DB SQL SELECTs are permitted.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never execute `INSERT`, `UPDATE`, `DELETE`, or DDL against `admin_payments`, `admin_expenses`, or `admin_refunds`.**
   Consequence: Violates single authoritative table ownership (`Rule 39A`) and risks corrupting financial source records.
   Rule: 39A.

3. **Never use floating-point arithmetic for monetary totals or silently turn DB failures into zeroed reports.**
   Consequence: Rounding drift or fake `0` P&L totals hide real DB outages. Always use `BigInt` and throw typed `503`/`500` exceptions.
   Rule: 73, 109, 36.

4. **Never trust client-supplied `libraryId` or omit `deleted_at IS NULL` / tenant predicates on any subquery.**
   Consequence: Cross-tenant financial data leakage (P0 security vulnerability).
   Rule: 0G, 29, 39.

5. **Never filter `admin_refunds` dates using naive UTC-host `created_at::date` without `processed_date` and tenant business timezone.**
   Consequence: Shifts late-evening Indian refunds across month/day boundaries.
   Rule: 71, 124.

6. **Never use raw numeric HTTP status codes or exceed Rule 75 file-size ceilings.**
   Consequence: Status code bugs and oversized AI contexts.
   Rule: 9, 75.
