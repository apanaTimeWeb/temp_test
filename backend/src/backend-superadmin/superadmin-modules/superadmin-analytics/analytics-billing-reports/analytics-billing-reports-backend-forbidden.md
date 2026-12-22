# Superadmin analytics-billing-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-modules (`analytics-platform-reports`, `analytics-security-reports`, `analytics-usage-reports`).**
   Consequence: Breaks the Backend Sub-Module ZIP Guarantee and couples independent analytics repair units.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-analytics/common/`, `superadmin-analytics/shared/`, or loose business files at the domain root.**
   Consequence: Re-introduces shared business coupling and violates domain quarantine.
   Rule: 0A.2 item 3, Critical Structure Gate.

3. **Never call `SuperadminAnalyticsBillingReportsReadRepository`, `AnalyticsRepository`, or `WriteRepository` directly from controllers.**
   Consequence: Skips service-layer RBAC assertion (`superadmin.analytics.view`), date-range validation, and honest export truncation reporting.
   Rule: 7, 8, 89.

4. **Never place SQL, ORM query builders, or in-memory `Map` business state inside services or controllers.**
   Consequence: Bypasses centralized parameterization, `ESCAPE '\\'`, and soft-delete review; RAM state diverges across instances.
   Rule: 7, 29, 89.

5. **Never swallow PostgreSQL errors or return fake zeros/empty arrays when `DataSource` or repositories are uninitialized or failing.**
   Consequence: Masks production DB outages and missing billing tables as healthy `₹0` revenue reports.
   Rule: 36, Gate 1 (03).

6. **Never interpolate raw `err.message`, SQL text, or stack traces into `SuperadminAnalyticsBillingReportsInternalException`.**
   Consequence: Leaks database schema, constraint names, or internal infrastructure details to API clients.
   Rule: 28, 35, Gate 3 (11).

7. **Never use `SORT_COLUMN_MAP[sortBy]` without `Object.hasOwn()` or skip `ESCAPE '\\'` on `ILIKE` search patterns.**
   Consequence: Prototype-chain lookup bugs in `ORDER BY` and wildcard abuse in search queries.
   Rule: 92.

8. **Never add a default value to `exportFormat` on `SuperadminAnalyticsBillingReportsBillingReportExportRequestDto`.**
   Consequence: `class-transformer` overwrites frontend `{ format: 'download' | 'json' }` requests and forces `'CSV'` exports.
   Rule: 67, 82A.

9. **Never drop `SuperadminIdempotencyInterceptor` on `POST` routes or add `deleted_at` filters to immutable `superadmin_billing_credit_notes` / `superadmin_billing_payment_receipts` tables.**
   Consequence: Duplicate audit/outbox entries on retries, or runtime SQL errors against append-only financial tables.
   Rule: 29, 103, 119.
