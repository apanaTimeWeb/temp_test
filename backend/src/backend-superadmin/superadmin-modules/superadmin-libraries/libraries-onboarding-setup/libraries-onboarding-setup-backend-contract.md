# Superadmin libraries-onboarding-setup Frozen API & Event Contract

Base path: `/api/v1/superadmin/libraries/onboarding` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/libraries/onboarding/save`
- **Handler**: `SuperadminLibrariesOnboardingSetupCommandController.saveStep` → `SuperadminLibrariesOnboardingSetupOnboardingSaveService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `OnboardingSaveRequestSchema` (superadmin-libraries-onboarding-setup-onboarding-save-request.dto.ts): `libraryId`, `step`, `branchDetails`, `shifts`, `seats`, `plans`
  - `SuperadminLibrariesOnboardingSetupOnboardingSaveRequestDto` (superadmin-libraries-onboarding-setup-onboarding-save-request.dto.ts): fields not statically extractable
  - `SuperadminLibrariesOnboardingSetupCommandResponseDto` (superadmin-libraries-onboarding-setup-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/superadmin/libraries/onboarding/:libraryId`
- **Handler**: `SuperadminLibrariesOnboardingSetupQueryController.getState` → `SuperadminLibrariesOnboardingSetupOnboardingStateQueryService.getStateRag()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto` (superadmin-libraries-onboarding-setup-onboarding-state-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `LIBRARIES.ONBOARDING.SAVED`
- Constant: `ONBOARDING_SAVED`
- Emitting service(s): `SuperadminLibrariesOnboardingSetupStateRepository` (when `step < 4`)
- Transport: transactional `public.outbox_events` row committed alongside `public.audit_logs`.

### `LIBRARIES.ONBOARDING.COMPLETED`
- Constant: `ONBOARDING_COMPLETED`
- Emitting service(s): `SuperadminLibrariesOnboardingSetupStateRepository` (when `step >= 4`)
- Transport: transactional `public.outbox_events` row committed alongside `public.audit_logs`.

### `LIBRARIES.ONBOARDING.SKIPPED`
- Constant: `ONBOARDING_SKIPPED`
- Emitting service(s): reserved constant (no active skip endpoint yet)
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
