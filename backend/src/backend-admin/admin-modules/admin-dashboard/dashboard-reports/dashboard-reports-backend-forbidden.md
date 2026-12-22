# Admin dashboard-reports Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`dashboard-overview`) from `dashboard-reports`.**
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-dashboard/common/`, `admin-dashboard/shared/` or loose business files at the `admin-dashboard` root.**
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call `AdminDashboardReportsRepository` directly from controllers; only `AdminDashboardReportsService` may call it.**
   Rule: 7, 8, 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Rule: 7, 89, 29

5. **Never trust `libraryId` or unauthorized `branchId` from request headers/query; always use verified JWT context (`@AdminTenantId()`, `@AdminTenantScope()`, `resolveAuthorizedBranchId`).**
   Rule: 0G, 83

6. **Never use host `CURRENT_DATE` or raw session-timezone `date_trunc` on timestamps instead of tenant `public.libraries.timezone` (`buildReportsBoundsCte`, fallback `'Asia/Kolkata'`).**
   Rule: 71, 124

7. **Never use inline or lowercase event strings; use `ADMIN_DASHBOARD_REPORTS_EVENTS.GENERATED` (`DASHBOARD.REPORTS.GENERATED`).**
   Rule: 50, 0A.2 item 7

8. **Never write/mutate tables owned by other submodules from `dashboard-reports` (strictly read-only authorized same-DB aggregation).**
   Rule: 0A.2, 38
