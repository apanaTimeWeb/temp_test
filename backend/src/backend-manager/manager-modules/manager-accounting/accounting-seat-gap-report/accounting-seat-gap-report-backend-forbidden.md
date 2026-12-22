# Manager accounting-seat-gap-report Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-modules (`accounting-daily-settlement`, `accounting-expenses`).**
   Consequence: Breaks autonomous sub-module isolation and ZIP portability.
   Rule: `0A.2` items 4 & 7, Gate 3.

2. **Never toggle an `OCCUPIED` or `EXPIRING` seat directly to `FREE` or `MAINTENANCE`.**
   Consequence: Corrupts active member seat allocation and causes double-booking.
   Rule: `41`, `24`.

3. **Never omit `m.branch_id = sh.branch_id` when joining `admin_members` onto `admin_shifts`.**
   Consequence: Cross-branch member occupancy bleed distorts revenue gap calculations.
   Rule: `0G`, `16`.

4. **Never pass uncast status parameters against PostgreSQL `admin_seats_status_enum` or ignore JWT `branchId` on `PATCH /:id/status`.**
   Consequence: Runtime PG enum crash or cross-branch shift/seat sabotage.
   Rule: `0G`, `95`.

5. **Never compute monetary revenue with floating-point `Number` arithmetic.**
   Consequence: Precision drift on large `BIGINT` minor-unit totals.
   Rule: `73`, `109`.

6. **Never create competing ORM entities or DDL migrations for `admin_shifts`, `admin_seats`, `admin_members`, or `admin_enquiries` inside `backend-manager`.**
   Consequence: Violates single authoritative table ownership.
   Rule: `39A`.

7. **Never expose raw lead `phone` numbers inside `?format=rag` projections or skip `audit_logs`/`outbox_events` on mutations.**
   Consequence: PII leakage to LLM context and broken audit traceability.
   Rule: `30`, `35`, `117`.
