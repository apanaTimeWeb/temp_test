# Superadmin Usage — Forbidden Patterns & Domain Isolation Rules

1. **Zero Cross-Submodule Coupling:**
   - `usage_overview/` MUST NOT import components, hooks, stores, or schemas from sibling domains.
   - Communication between sub-modules is strictly via URL navigation and search parameters (`?libraryId=`, `?status=`).

2. **Zero Parent Shared Folder:**
   - No `superadmin_usage/common/`, `superadmin_usage/components/`, or `superadmin_usage/utils/`.

3. **Zero Silent Extra Billing:**
   - Never implement automatic hidden debit or overage billing without explicit SuperAdmin approval. Hard stop or transparent notification is mandatory.

4. **Zero Inline Magic Colors:**
   - All colors must map to semantic theme tokens or approved Tailwind classes. No unmapped hex strings in JSX.
