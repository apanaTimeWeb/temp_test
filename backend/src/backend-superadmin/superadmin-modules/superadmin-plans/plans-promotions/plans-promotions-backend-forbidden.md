# plans-promotions — Sub-Module Forbidden Patterns

## FORBIDDEN-1: Importing Sibling `plans-pricing-catalog` Code or Services
Pattern: Any `import ... from '../../plans-pricing-catalog/...'` or sibling NestJS provider injection.
Consequence: Violates autonomous sub-module isolation and fails `platform-wet-source-audit.mjs`.
Rule: Rule 0A.2, Rule 0B.

## FORBIDDEN-2: Storing Lowercase or Unvalidated Promo Codes
Pattern: Persisting `code` without trimming, uppercasing, and `[A-Z0-9][A-Z0-9_-]*` check constraint parity.
Consequence: Duplicate case-variant promo codes and constraint failures.
Rule: Rule 46, Rule 100.

## FORBIDDEN-3: Allowing Both Percentage and Fixed Discount Simultaneously
Pattern: Setting both `discountPercent` and `discountAmountMinor` non-null on the same promotion record.
Consequence: Ambiguous invoice discount calculation and `CHK_sa_promotions_discount_kind` violation.
Rule: Rule 95, Rule 100.

## FORBIDDEN-4: Updating `usesCount` Directly Without Redemption Ledger Rows
Pattern: Incrementing a mutable counter without inserting an immutable `SuperadminPlansPromotionsPromotionRedemptionEntity` record.
Consequence: Breaks auditability and redemption cap enforcement.
Rule: Rule 30, Rule 41.

## FORBIDDEN-5: Direct TypeORM Entity Mutation Inside Services
Pattern: Calling `.save()` on `SuperadminPlansPromotionsPromotionEntity` outside `WriteRepository`.
Consequence: Bypasses optimistic revision locking (`If-Match`) and transactional outbox event emission.
Rule: Rule 99.
