# Superadmin analytics-usage-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`analytics-billing-reports`, `analytics-platform-reports`, `analytics-security-reports`).**
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-analytics/common/`, `superadmin-analytics/shared/`, barrel `index.ts` files, or loose business files at the domain root.**
   Rule: 0A.2 item 3, Rule 84.

3. **Never call repositories directly from controllers; only `SuperadminAnalyticsUsageReportsService` orchestrates `read`, `analytics`, and `write` repositories.**
   Rule: 7, 8, 89.

4. **Never place SQL, ORM query builders, or RAM-only `new Map()` business state inside services or controllers.**
   Rule: 7, 29, 89.

5. **Never trust client-supplied `actorId`, `roleId`, or `libraryId` for authorization; always use `resolveVerifiedSuperadminActor(req)`.**
   Rule: 0G, 83.

6. **Never drop `SuperadminIdempotencyInterceptor` from `POST /overview` or `POST /export`, and never emit lowercase/non-canonical event names.**
   Rule: 103, 49.

7. **Never swallow DB failures behind fake zeros, leak raw driver `err.message`, fabricate `new Date()` for null timestamps, or include `adminEmail` in `?format=rag` markdown.**
   Rule: 03, 17, 35, 117.
