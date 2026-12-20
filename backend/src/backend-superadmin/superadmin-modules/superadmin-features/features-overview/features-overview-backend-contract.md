# Superadmin features-overview Frozen API & Event Contract

Base paths:
- Overview: `/api/v1/superadmin/features/overview` (and `/superadmin/features/overview`)
- Tenant Overrides: `/api/v1/superadmin/features/tenant-overrides`, `/api/v1/superadmin/features/overview/tenant-overrides` (and non-prefixed equivalents)

Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Interceptors: `SuperadminResponseInterceptor` (all 4 controllers), `SuperadminIdempotencyInterceptor` (both command controllers)
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## Overview Endpoints (`FeaturesOverviewModule`)
1. `GET /api/v1/superadmin/features/overview` — permission `superadmin.features.overview.view`; query `search`, `category`, `format` (`json` | `rag`). Loads once via `allAsync()` and filters in memory.
2. `GET /api/v1/superadmin/features/overview/libraries` — permission `superadmin.features.overview.view`; lists active libraries, subscription plan tier, and non-closed branches (single canonical `ApiResponse<T>` envelope).
3. `POST /api/v1/superadmin/features/overview/toggle` — permission `superadmin.features.overview.platform_toggle`; toggles platform default or plan-tier flag. Emits `FEATURES.PLATFORM_DEFAULT.TOGGLED`.
4. `PUT /api/v1/superadmin/features/overview/plan-entitlements` — permission `superadmin.features.overview.plan_entitlement.update`; updates starter/professional/enterprise flags. Emits `FEATURES.PLAN_ENTITLEMENT.UPDATED`.
5. `POST /api/v1/superadmin/features/overview/simulate-guard` — permission `superadmin.features.overview.api_simulate`; read-only simulation of API guard outcome.

## Tenant Override Endpoints (`FeaturesTenantOverridesModule`)
6. `GET /api/v1/superadmin/features/overview/tenant-overrides` — permission `superadmin.features.tenant_overrides.view`; query `tenantId`, `format` (`json` | `rag`, strictly validated).
7. `POST /api/v1/superadmin/features/overview/tenant-overrides` — permission `superadmin.features.tenant_overrides.save`; supersedes prior active override for same `tenant_id + branch_id + module_id` atomically. Emits `FEATURES.TENANT_OVERRIDE.SAVED`.
8. `DELETE /api/v1/superadmin/features/overview/tenant-overrides/:overrideId` — permission `superadmin.features.tenant_overrides.delete`; soft-deletes override (`404` if missing). Emits `FEATURES.TENANT_OVERRIDE.DELETED`.

## Emitted Domain Events (Canonical Rule 50, transactional `public.outbox_events`)
- `FEATURES.PLATFORM_DEFAULT.TOGGLED`
- `FEATURES.PLATFORM_DEFAULT.UPDATED`
- `FEATURES.PLAN_ENTITLEMENT.UPDATED`
- `FEATURES.TENANT_OVERRIDE.SAVED`
- `FEATURES.TENANT_OVERRIDE.DELETED`
*(Pending registration in host `src/core/event-registry.constants.ts`.)*

## Consumed Events
None declared.
