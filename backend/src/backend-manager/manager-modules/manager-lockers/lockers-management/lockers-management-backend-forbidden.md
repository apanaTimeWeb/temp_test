# Forbidden Rules — lockers-management

1. Do NOT import sibling submodules under `manager-modules/`.
2. Do NOT use ghost enum `'UNPAID'` for `public.manager_fines.status` (use `'PENDING'` or `'PAID'`).
3. Do NOT interpolate SQL fragments (e.g. `${dto.vacateNow ? ... : ''}`) into query strings.
4. Do NOT deduct from `admin_security_deposits` without `FOR UPDATE`, `branch_id`, `BigInt` cap check, and `revision + 1`.
5. Do NOT trust client DTO `allottedByStaffId` / `allottedByManager` over verified JWT `actorId`.
6. Do NOT skip branch checks on joins (`m`, `s`, `sh`) or mutation locks.
7. Do NOT leak PII (`student`, `smartId`, `name`, `phone`, `email`, `libraryId`, secrets) in `?format=rag`.
