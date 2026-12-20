# Superadmin data-archive-retention Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules from `data-archive-retention`.**
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-data/common/`, `superadmin-data/shared/`, or loose business files at the domain root.**
   Rule: 0A.2 item 3.

3. **Never call read/write repositories directly from controllers; always route through `SuperadminDataArchivalRetentionPolicyService`.**
   Rule: 7, 8, 89.

4. **Never swallow DB errors inside `getRecordActionAsync`, `findRuleByIdAsync`, or `listRulesAsync` (turning failure into `null` or `[]` bypasses statutory legal holds).**
   Rule: Gate 1.03, P0 safety.

5. **Never resurrect soft-deleted rows via `ON CONFLICT ... DO UPDATE SET deleted_at = NULL`. Always guard with `WHERE ... deleted_at IS NULL`.**
   Rule: 29, data integrity.

6. **Never fabricate `activeRetentionRulesCount: 1` when PostgreSQL has `0` rows or count released `superadmin_legal_holds` rows as active holds.**
   Rule: Gate 1.03, Gate 1.04.

7. **Never drop `SuperadminResponseInterceptor` or `SuperadminIdempotencyInterceptor` from the command controller or `SuperadminResponseInterceptor` from the query controller.**
   Rule: 103, Gate 3.

8. **Never add inline `CREATE TABLE IF NOT EXISTS` in repositories or leak `storage_ref` in `TenantArchiveReadRepository`.**
   Rule: 24, PII/security isolation.

9. **Never modify historical applied migration `1796479600020` blindly; track its schema drift explicitly under host DB governance.**
   Rule: migration safety.
