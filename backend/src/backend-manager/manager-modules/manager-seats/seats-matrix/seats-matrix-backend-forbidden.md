# Manager seats-matrix Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or `@Module` from sibling sub-modules (e.g., `seats-history`).**
   Rule: `0A.2`, Gate 3.

2. **Never create `manager-seats/common/`, `manager-seats/shared/` or loose business files at the `manager-seats` root.**
   Rule: `0A.2`, Critical Structure Gate.

3. **Never write unregistered event names or ghost PG enum values like `'TRANSFERRED'` on `manager_seat_allocation_history.status`.**
   Only live PG labels `ACTIVE`, `COMPLETED`, `RELEASED` (cast with `::public.manager_seat_allocation_history_status_enum`) and registered events from `src/core/event-registry.constants.ts` are permitted.
   Rule: `ADR-001`, `18`, `50`.

4. **Never place SQL, ORM query builders or in-memory business state (`new Map()`) inside controllers or services.**
   Rule: `7`, `29`, `89`.

5. **Never bypass cross-branch isolation or derive `libraryId`/`actorBranchId` from request body/query.**
   All cross-branch reads, allocations, updates, releases, and swaps must throw `403 FORBIDDEN`.
   Rule: `0G`, `83`.

6. **Never use PG server UTC `CURRENT_DATE` or Node `new Date().toISOString()` for tenant business dates.**
   Always resolve tenant `businessDate` via `public.libraries.timezone` (`resolveTenantBusinessDate`).
   Rule: `66`, `ADR-001`.

7. **Never leak occupant PII (`student`, `studentName`, `smartId`, `phone`, `email`, `libraryId`) into `?format=rag` projections.**
   Rule: `117`.
