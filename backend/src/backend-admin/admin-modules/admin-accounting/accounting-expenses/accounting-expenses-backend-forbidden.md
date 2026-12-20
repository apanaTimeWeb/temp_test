# Admin accounting-expenses Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`accounting-daily-settlement`, `accounting-financial-reports`, `accounting-seat-gap-report`).**
   Consequence: Breaks standalone AI repairability and creates hidden cross-submodule coupling.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `admin-accounting/common/`, `admin-accounting/shared/`, or loose business files at the `admin-accounting` root.**
   Consequence: Re-introduces shared business coupling and violates domain quarantine.
   Rule: 0A.2 item 3, Critical Structure Gate.

3. **Never query nonexistent `is_active` column on live `public.admin_expense_categories`.**
   Consequence: Runtime `42703: column "is_active" does not exist` crash whenever `categoryId` is provided on `POST /expenses`. Filter strictly with `deleted_at IS NULL` and `library_id = $2::uuid`.
   Rule: 24, 90 Gate 5.

4. **Never leave unqualified `library_id` in `RETURNING` subqueries or trust client-supplied `approvedBy` / `libraryId`.**
   Consequence: Cross-tenant branch name leakage (tautology `b.library_id = b.library_id`) or audit-trail spoofing (P0 security vulnerability).
   Rule: 0G, 30, 39, 83.

5. **Never skip `FOR UPDATE`, `audit_logs`, `outbox_events`, or `IdempotencyInterceptor` on `POST`/`PATCH` expense mutations.**
   Consequence: Concurrent approval races, duplicate expenses, and missing immutable audit/event history.
   Rule: 8A.1, 30, 41, 103, 118.

6. **Never accept `javascript:` URLs in `receiptUrl`, unescaped `ILIKE` search patterns, raw SQL/stack leaks, or raw numeric HTTP status codes.**
   Consequence: Stored XSS, wildcard DoS, sensitive leak, or silent status code bugs.
   Rule: 6, 9, 28, 35, 46, 92.

7. **Never exceed Rule 75 file-size ceilings or hard-delete `admin_expenses` rows.**
   Consequence: Bloated files degrade AI edits and hard deletes break financial audit recovery.
   Rule: 29, 75.
