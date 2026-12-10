# Superadmin features-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/features/overview` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/features/overview/toggle`
- **Handler**: `SuperadminFeaturesOverviewCommandController.toggle` → `SuperadminFeaturesOverviewPlatformToggleService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.overview.platform_toggle`
- **Validated input schemas**:
  - `SuperadminFeaturesOverviewPlatformToggleSchema` (superadmin-features-overview-platform-toggle-request.dto.ts): `moduleId`, `level`, `enabled`
  - `SuperadminFeaturesOverviewPlatformToggleRequestDto` (superadmin-features-overview-platform-toggle-request.dto.ts): fields not statically extractable
  - `SuperadminFeaturesOverviewCommandResponseDto` (superadmin-features-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/features/overview/plan-entitlements`
- **Handler**: `SuperadminFeaturesOverviewCommandController.updateEntitlements` → `SuperadminFeaturesOverviewPlanEntitlementUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.features.overview.plan_entitlement.update`
- **Validated input schemas**:
  - `SuperadminFeaturesOverviewPlanEntitlementUpdateSchema` (superadmin-features-overview-plan-entitlement-update-request.dto.ts): `moduleId`, `starterPlanAllowed`, `professionalPlanAllowed`, `enterprisePlanAllowed`
  - `SuperadminFeaturesOverviewPlanEntitlementUpdateRequestDto` (superadmin-features-overview-plan-entitlement-update-request.dto.ts): fields not statically extractable
  - `SuperadminFeaturesOverviewCommandResponseDto` (superadmin-features-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/superadmin/features/overview/simulate-guard`
- **Handler**: `SuperadminFeaturesOverviewCommandController.simulateGuard` → `SuperadminFeaturesOverviewApiGuardSimulationService.simulate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.overview.api_simulate`
- **Validated input schemas**:
  - `SuperadminFeaturesOverviewApiGuardSimulationSchema` (superadmin-features-overview-api-guard-simulation-request.dto.ts): `moduleId`, `endpoint`, `method`, `planTier`, `tenantOverride`
  - `SuperadminFeaturesOverviewApiGuardSimulationRequestDto` (superadmin-features-overview-api-guard-simulation-request.dto.ts): `method`, `tenantOverride`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/features/overview`
- **Handler**: `SuperadminFeaturesOverviewQueryController.list` → `SuperadminFeaturesOverviewPlatformModuleStateQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.overview.view`
- **Validated input schemas**:
  - `SuperadminFeaturesOverviewFilterSchema` (superadmin-features-overview-filter.dto.ts): `search`, `category`, `format`
  - `SuperadminFeaturesOverviewFilterDto` (superadmin-features-overview-filter.dto.ts): `search`, `category`, `format`
  - `SuperadminFeaturesOverviewPlatformModuleStateResponseDto` (superadmin-features-overview-platform-module-state-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `FEATURES.PLATFORM_DEFAULT.TOGGLED`
- Constant: `PLATFORM_DEFAULT_TOGGLED`
- Emitting service(s): `SuperadminFeaturesOverviewPlatformToggleService`
- Transport: via the outbox port declared in the module contracts.

### `FEATURES.PLAN_ENTITLEMENT.UPDATED`
- Constant: `PLAN_ENTITLEMENT_UPDATED`
- Emitting service(s): `SuperadminFeaturesOverviewPlanEntitlementUpdateService`
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
