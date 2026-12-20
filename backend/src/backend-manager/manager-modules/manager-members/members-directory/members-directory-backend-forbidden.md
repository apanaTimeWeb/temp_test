# Forbidden Rules — members-directory

1. Do NOT import sibling submodules under `manager-modules/`.
2. Do NOT send raw `'ON_LEAVE'` to PostgreSQL `admin_members_status_enum` (map to `'SUSPENDED'`).
3. Do NOT assume `manager_alumni_records` has a `revision` column (`ADR-001`).
4. Do NOT emit unregistered events (`manager.members.directory.*`).
5. Do NOT skip `branch_id` checks on joins (`s`, `sh`, `lk`, `ref`), profile ref lookups (`shift`, `seat`, `locker`), or writes.
6. Do NOT overwrite an `OCCUPIED` seat held by another member during profile edit (`409`).
7. Do NOT leak PII (`name`, `phone`, `email`, `smartId`, `address`, `dob`, `guardian`, `emergencyContact`, `referredBy`, `documents`, `libraryId`) in `?format=rag`.
