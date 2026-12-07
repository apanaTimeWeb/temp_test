# superadmin-branches — Backend Forbidden Patterns

## FORBIDDEN-1: Cross-DB Physical Foreign Keys Spanning MASTER_DB and TENANT_DB
Pattern: Declaring a physical SQL `FOREIGN KEY` from `branches` (`TENANT_DB`) to `libraries` (`MASTER_DB`).
Consequence: Violates Rule 39B tenant database isolation.
Rule: Rule 39A, Rule 39B.

## FORBIDDEN-2: Closing a Branch with Unreturned Books or Pending Member Dues
Pattern: Updating branch status to `closed` when `outstandingBooks > 0` or `memberDuesMinor > 0`.
Consequence: Orphaned physical inventory and uncollected tenant financial dues.
Rule: Rule 36, Branch Close Safety Contract.

## FORBIDDEN-3: Hard Deleting Branch Rows
Pattern: Running `DELETE FROM branches` instead of soft delete (`deleted_at`) / archive status.
Consequence: Destroys financial and circulation audit history.
Rule: Rule 29.

## FORBIDDEN-4: Querying Tenant Branches Without `gymId` Predicate
Pattern: Reading or mutating `branches` without verified JWT `gymId` tenant routing + query filter.
Consequence: Cross-tenant branch data leakage (P0 IDOR).
Rule: Rule 0G, Rule 39.

## FORBIDDEN-5: Manager Transfer Without Audit Justification (`reason`)
Pattern: Updating branch manager assignment without a minimum 5-char `reason` and audit event.
Consequence: Untraceable custody change of branch operations.
Rule: Rule 30, Rule 103.
