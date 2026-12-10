# Admin accounting-expenses Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (accounting-daily-settlement, accounting-financial-reports, accounting-seat-gap-report) from accounting-expenses.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: accounting-expenses can no longer be compiled/repaired in isolation and a change in a sibling silently alters accounting-expenses behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-accounting/common/`, `admin-accounting/shared/` or loose business files at the admin-accounting root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call AdminAccountingExpensesRepository (tables branches, admin_expense_categories, admin_expenses) from controllers such as AdminAccountingExpensesCommandController; only services of accounting-expenses may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside accounting-expenses's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never return ORM entities (`AdminAccountingExpensesCategoryEntity`, `AdminAccountingExpensesExpenseEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89
