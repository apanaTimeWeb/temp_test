# Superadmin usage-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/usage/overview` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptor: `SuperadminResponseInterceptor`

## Public HTTP Endpoints (3 Active Routes)

### 1. `GET /api/v1/superadmin/usage/overview`
- **Handler**: `SuperadminUsageOverviewQueryController.list` -> `SuperadminUsageOverviewUsageListQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.usage.overview.view`
- **Query Params**: `search` (`<=120`, LIKE-escaped), `planTier` (`<=60`, LIKE-escaped), `severity` (`ALL|NORMAL|WARNING_80|CRITICAL_90|EXCEEDED_100`), `overagePolicy`, `hasPendingRequest`, `page` (`1..10000`, default `1`), `limit` (`1..100`, default `20`), `format` (`json|rag`)
- **Response**: Wrapped by `SuperadminResponseInterceptor` (direct when `?format=rag`).

### 2. `GET /api/v1/superadmin/usage/overview/summary`
- **Handler**: `SuperadminUsageOverviewQueryController.summary` -> `SuperadminUsageOverviewSystemUsageSummaryQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.usage.overview.view`

### 3. `GET /api/v1/superadmin/usage/overview/libraries/:libraryId`
- **Handler**: `SuperadminUsageOverviewQueryController.libraryDetail` -> `SuperadminUsageOverviewLibraryUsageDetailQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.usage.overview.detail`

## Emitted Domain Events
None (read-only module).

## Consumed Events
None declared.

## Table Notes
- Reads live counts from `public.libraries`, `public.branches`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`, `public.role_user_assignments`, `public.roles`, `public.admin_staff`, `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.audit_logs`. Empty legacy table `public.superadmin_usage_overview_records` is dropped by `1796600000082`.
