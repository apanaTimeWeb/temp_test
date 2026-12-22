# AI Repair Scope — members-directory

- **Module Path:** `backend/src/backend-manager/manager-modules/manager-members/members-directory`
- **Role / Domain:** `manager` / `manager-members`
- **Cross-Role Write Tables:** `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.admin_security_deposits`, `public.manager_alumni_records`, `public.manager_seat_allocation_history`
- **Same-DB Reads:** `public.admin_membership_plans`, `public.admin_shifts`, `public.branches`, `public.libraries`
- **Owned Audit/Outbox:** `public.audit_logs`, `public.outbox_events`
- **Writable Scope:** Only files inside `members-directory/`. Never edit sibling submodules, `manager-core/`, `src/core/`, or `frontend/`.
- **External Dependency Budget:** `7/7` core contracts (`contracts/required-core-contracts.json`).
