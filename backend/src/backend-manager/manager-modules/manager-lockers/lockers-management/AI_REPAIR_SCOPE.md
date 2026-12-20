# AI Repair Scope — lockers-management

- **Module Path:** `backend/src/backend-manager/manager-modules/manager-lockers/lockers-management`
- **Role / Domain:** `manager` / `manager-lockers`
- **Cross-Role Write Tables:** `public.admin_lockers`, `public.admin_members`, `public.admin_security_deposits`, `public.manager_fines`
- **Same-DB Reads:** `public.admin_seats`, `public.admin_shifts`, `public.branches`, `public.libraries`
- **Owned Audit/Outbox:** `public.audit_logs`, `public.outbox_events`
- **Writable Scope:** Only files inside `lockers-management/`. Never edit sibling submodules, `manager-core/`, `src/core/`, or `frontend/`.
- **External Dependency Budget:** `7/7` core contracts (`contracts/required-core-contracts.json`).
