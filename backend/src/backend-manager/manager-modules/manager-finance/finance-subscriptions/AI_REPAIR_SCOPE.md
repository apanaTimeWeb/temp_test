# AI Repair Scope — finance-subscriptions

- **Module Path:** `backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions`
- **Role / Domain:** `manager` / `manager-finance`
- **Owned Table:** `public.manager_member_subscriptions` (`1796600000023`, do NOT rewrite applied migration)
- **Cross-Role Write Tables:** `public.admin_members`, `public.admin_payments`
- **Same-DB Reads:** `public.admin_membership_plans`, `public.admin_shifts`, `public.branches`, `public.libraries`
- **Owned Audit/Outbox:** `public.audit_logs`, `public.outbox_events`
- **Writable Scope:** Only files inside `finance-subscriptions/`. Never edit sibling submodules, `manager-core/`, `src/core/`, `frontend/`, or applied migrations.
- **External Dependency Budget:** `7/7` core contracts (`contracts/required-core-contracts.json`).
