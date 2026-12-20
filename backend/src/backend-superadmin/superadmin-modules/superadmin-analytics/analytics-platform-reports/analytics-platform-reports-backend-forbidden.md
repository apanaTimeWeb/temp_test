# Superadmin analytics-platform-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or `@Module` from sibling sub-modules (`analytics-billing-reports`, `analytics-security-reports`, `analytics-usage-reports`).**
   Consequence: Breaks the Backend Sub-Module ZIP Guarantee and couples independent analytics repair units.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-analytics/common/`, `superadmin-analytics/shared/`, or loose business files at the domain root.**
   Consequence: Violates domain quarantine and introduces hidden shared coupling.
   Rule: 0A.2 item 3, Critical Structure Gate.

3. **Never call `ReadRepository`, `AnalyticsRepository`, or `WriteRepository` directly from controllers.**
   Consequence: Bypasses service-layer RBAC (`superadmin.analytics.view`), date validation, and honest truncation messages.
   Rule: 7, 8, 89.

4. **Never place SQL, ORM query builders, or in-memory `Map` business state inside services or controllers.**
   Consequence: Bypasses parameterization, `ESCAPE '\\'`, and soft-delete review.
   Rule: 7, 29, 89.

5. **Never swallow PostgreSQL errors or return fake zeros/100% retention when `DataSource` or repositories are missing or failing.**
   Consequence: Masks DB outages as healthy platform metrics.
   Rule: 36, Gate 1 (03).

6. **Never interpolate raw `err.message`, SQL text, or stack traces into `SuperadminAnalyticsPlatformReportsInternalException`.**
   Consequence: Leaks schema details and internal infrastructure errors to API clients.
   Rule: 28, 35, Gate 3 (11).

7. **Never expose `contact_email` / `adminEmail` PII inside RAG markdown projections.**
   Consequence: Leaks tenant contact PII into LLM/RAG prompts.
   Rule: 35, 117.

8. **Never use `SORT_COLUMN_MAP[sortBy]` without `Object.hasOwn()` or skip `ESCAPE '\\'` on `ILIKE` search patterns.**
   Consequence: Prototype-chain lookup bugs in `ORDER BY` and wildcard abuse in search.
   Rule: 92.

9. **Never add a default value to `exportFormat` on `SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto`.**
   Consequence: `class-transformer` masks frontend `{ format: 'download' | 'json' }` requests and forces `'CSV'`.
   Rule: 67, 82A.
