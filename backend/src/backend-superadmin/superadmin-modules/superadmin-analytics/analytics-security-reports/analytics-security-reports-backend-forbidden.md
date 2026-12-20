# Superadmin analytics-security-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, or the `@Module` of sibling sub-modules (`analytics-billing-reports`, `analytics-platform-reports`, `analytics-usage-reports`).**
   Consequence: Breaks strict 1:1 submodule isolation and standalone repairability.
   Rule: 0A.2 items 4 & 7, Gate 3.

2. **Never create `superadmin-analytics/common/`, `superadmin-analytics/shared/`, barrel `index.ts` files, or loose business files at the domain root.**
   Consequence: Introduces hidden coupling across autonomous analytics submodules.
   Rule: 0A.2 item 3, Rule 84.

3. **Never call repositories directly from controllers; only `SuperadminAnalyticsSecurityReportsService` may orchestrate `read`, `analytics`, and `write` repositories.**
   Consequence: Bypasses RBAC, date validation, truncation reporting, and audit/outbox guarantees.
   Rule: 7, 8, 89.

4. **Never place SQL, ORM query builders, or RAM-only `new Map()` business state inside services or controllers.**
   Consequence: SQL misses parameterization/escaping review and in-memory state loses durability.
   Rule: 7, 29, 89.

5. **Never trust client-supplied `actorId`, `roleId`, or `libraryId` for authorization; always use `resolveVerifiedSuperadminActor(req)`.**
   Consequence: Actor impersonation and privilege escalation risk (P0 security failure).
   Rule: 0G, 83.

6. **Never drop `SuperadminIdempotencyInterceptor` from `POST /overview` or `POST /export`, and never emit lowercase/non-canonical event names.**
   Consequence: Duplicate audit/outbox side effects on retry and event registry rejection.
   Rule: 103, 49.

7. **Never swallow DB errors behind fake zeros, return raw driver `err.message`, fabricate `new Date()` for null timestamps, or expose `adminEmail` / raw `ipAddress` in `?format=rag` markdown.**
   Consequence: Masks outages, leaks internals, falsifies audit timestamps, or exposes PII to LLM consumers.
   Rule: 03, 17, 35, 117.
