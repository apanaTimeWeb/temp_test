# AI Repair Scope — members-alumni

- **Module Path:** `backend/src/backend-manager/manager-modules/manager-members/members-alumni`
- **Role / Domain:** `manager` / `manager-members`
- **Owned Table:** `public.manager_alumni_records` (`1796600000025`, do NOT rewrite applied migration)
- **Cross-Role Write Tables:** `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.admin_security_deposits`, `public.manager_seat_allocation_history`
- **Same-DB Reads:** `public.branches`
- **Owned Audit/Outbox:** `public.audit_logs`, `public.outbox_events`
- **Writable Scope:** Only files inside `members-alumni/`. Never edit sibling submodules, `manager-core/`, `src/core/`, `frontend/`, or applied migrations.
- **External Dependency Budget:** `7/7` core contracts (`contracts/required-core-contracts.json`).
