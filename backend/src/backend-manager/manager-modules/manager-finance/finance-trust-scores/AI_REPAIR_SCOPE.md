# AI Repair Scope — finance-trust-scores

- **Module Path:** `backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores`
- **Role / Domain:** `manager` / `manager-finance`
- **Owned Table (Read-Only Module):** `public.manager_member_trust_scores` (`1796600000024`, do NOT rewrite applied migration)
- **Same-DB Reads:** `public.admin_members`, `public.admin_shifts`, `public.branches`, `public.libraries`
- **Writable Scope:** Only files inside `finance-trust-scores/`. Never edit sibling submodules, `manager-core/`, `src/core/`, `frontend/`, or applied migrations.
- **External Dependency Budget:** `6/7` core contracts (`contracts/required-core-contracts.json`).
