# Admin accounting-seat-gap-report Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`accounting-daily-settlement`, `accounting-expenses`, `accounting-financial-reports`, `seats-management`, `shifts-management`, `members-directory`).**
   Consequence: Breaks standalone AI repairability; only read-only same-DB SQL SELECTs are permitted.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never execute `INSERT`, `UPDATE`, `DELETE`, or DDL against `admin_seats`, `admin_shifts`, `admin_members`, or `admin_payments`.**
   Consequence: Violates single authoritative table ownership (`Rule 39A`).
   Rule: 39A.

3. **Never use host `CURRENT_DATE` instead of tenant business timezone or unescaped `LIKE`/`ILIKE` patterns.**
   Consequence: Shifts gap-day boundaries across midnight and allows wildcard injection/DoS.
   Rule: 71, 92, 124.

4. **Never use floating-point math for estimated revenue loss or turn DB failures into zeroed reports.**
   Consequence: Rounding drift or hidden DB outages. Always use `BigInt` minor units and throw typed `503`/`500`.
   Rule: 36, 73, 109.

5. **Never trust client-supplied `libraryId` or omit `deleted_at IS NULL` / tenant predicates on any join or CTE.**
   Consequence: Cross-tenant data leakage (P0 security failure).
   Rule: 0G, 29, 39.
