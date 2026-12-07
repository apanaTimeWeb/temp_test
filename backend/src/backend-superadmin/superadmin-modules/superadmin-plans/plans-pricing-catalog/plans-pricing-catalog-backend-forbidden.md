# plans-pricing-catalog — Sub-Module Forbidden Patterns

## FORBIDDEN-1: Importing Sibling `plans-promotions` Code or Services
Pattern: Any `import ... from '../../plans-promotions/...'` or sibling NestJS provider injection.
Consequence: Violates autonomous sub-module isolation and fails `platform-wet-source-audit.mjs`.
Rule: Rule 0A.2, Rule 0B.

## FORBIDDEN-2: Direct TypeORM `repository.save()` Mutation Inside Services
Pattern: Mutating `SuperadminPlansPricingCatalogPricingPlanEntity` fields in a service and calling `.save()`.
Consequence: Bypasses `WriteRepository` optimistic revision checks (`If-Match`), audit log, and outbox atomicity.
Rule: Rule 99.

## FORBIDDEN-3: Returning Unwrapped Arrays or Float Prices in Catalog Responses
Pattern: Returning `PlanSnapshot[]` directly instead of `ApiSuccess<T>` envelope with `meta` and `monthlyMinor` integer strings.
Consequence: Breaks canonical `ApiResponse<T>` contract and multi-currency precision.
Rule: Rule 28, Rule 109.

## FORBIDDEN-4: Exposing `?format=rag` on POST/PUT Endpoints or Leaking Internal Fields
Pattern: Allowing `?format=rag` on command routes or including internal token/DB metadata in RAG markdown.
Consequence: Violates Rule 117 read-only RAG boundary.
Rule: Rule 117.

## FORBIDDEN-5: Querying `superadmin_saas_plans` Without `deleted_at IS NULL` & Read-Only Guard
Pattern: Executing catalog reads without `deleted_at IS NULL` or repeatable-read read-only transaction verification.
Consequence: Dirty reads or resurrected deleted plans during tenant onboarding.
Rule: Rule 29, Rule 39A.
