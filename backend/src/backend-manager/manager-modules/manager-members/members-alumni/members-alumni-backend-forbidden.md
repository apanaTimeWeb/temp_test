# Forbidden Rules — members-alumni

1. Do NOT import sibling submodules under `manager-modules/`.
2. Do NOT rewrite applied migration `1796600000025-ManagerMembersAlumni-CreateTable.ts`.
3. Do NOT assume a `revision` column exists on live PG `public.manager_alumni_records` (`ADR-001`).
4. Do NOT emit unregistered events (e.g. `manager.members.alumni.recorded`).
5. Do NOT use floating-point division for `securityDeposit` or `Number()` without `BigInt` guard for minor units.
6. Do NOT skip `branch_id` checks on joins (`m`, `s`, `d`) or writes (`admin_seats`, `admin_lockers`, `admin_security_deposits`, `admin_members`).
7. Do NOT leak PII (`name`, `phone`, `email`, `libraryId`, secrets) in `?format=rag`.
