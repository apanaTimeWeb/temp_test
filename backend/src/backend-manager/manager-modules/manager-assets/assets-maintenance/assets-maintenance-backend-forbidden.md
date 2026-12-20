# Manager assets-maintenance Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-module `assets-register`.**
   Consequence: Breaks autonomous sub-module isolation and ZIP portability.
   Rule: `0A.2` items 4 & 7, Gate 3.

2. **Never write invalid enum labels `'UNDER_MAINTENANCE'` or `'WORKING'` to `public.admin_assets.status`.**
   Consequence: Guaranteed PostgreSQL 500 crash (`invalid input value for enum admin_assets_status_enum`). Use `'UNDER_REPAIR'` and `'OPERATIONAL'`.
   Rule: `95`.

3. **Never pass `'OPEN'` directly to `public.manager_asset_maintenance_logs.status` without mapping to `'PENDING'`.**
   Consequence: Guaranteed PostgreSQL 500 crash (`invalid input value for enum manager_asset_maintenance_logs_status_enum`).
   Rule: `95`.

4. **Never cast `cost_minor` to `::double precision` or mutate `COMPLETED` tickets.**
   Consequence: Floating-point corruption and duplicate expense creation.
   Rule: `41`, `73`, `109`.

5. **Never file maintenance on `RETIRED` / `DISPOSED` assets or omit JWT `branch_id` predicates on reads/writes/deletes.**
   Consequence: Reactivates decommissioned assets or exposes/modifies another branch's tickets.
   Rule: `0G`, `41`.

6. **Never hardcode `paid_by = 'Manager'` / `requested_by = 'Manager'` or omit `audit_logs`/`outbox_events`.**
   Consequence: Breaks audit traceability and event consistency.
   Rule: `8A.1`, `30`, `50`.

7. **Never rewrite applied migration `1796600000001-ManagerAssetsMaintenance-CreateTable.ts` or query non-existent `revision` on `manager_asset_maintenance_logs`.**
   Consequence: Migration checksum drift and runtime SQL error (`column "revision" does not exist`).
   Rule: `24`.
