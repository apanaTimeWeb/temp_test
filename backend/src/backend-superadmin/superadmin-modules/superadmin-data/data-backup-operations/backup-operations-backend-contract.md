# Superadmin backup-operations Frozen API & Event Contract

Base path: `/api/v1/superadmin/backup/operations` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/backup/operations`
- **Handler**: `SuperadminBackupOperationsCommandController.trigger` → `SuperadminBackupOperationsService.trigger()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/backup/operations/schedules`
- **Handler**: `SuperadminBackupOperationsCommandController.createSchedule`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PATCH /api/v1/superadmin/backup/operations/schedules/:id`
- **Handler**: `SuperadminBackupOperationsCommandController.updateSchedule`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `PATCH /api/v1/superadmin/backup/operations/schedules/:id/toggle`
- **Handler**: `SuperadminBackupOperationsCommandController.toggleSchedule` → `SuperadminBackupOperationsService.toggleSchedule()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `POST /api/v1/superadmin/backup/operations/full-platform-backup`
- **Handler**: `SuperadminBackupOperationsCommandController.triggerFullBackup`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 6. `GET /api/v1/superadmin/backup/operations`
- **Handler**: `SuperadminBackupOperationsQueryController.list` → `SuperadminBackupOperationsService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

### 7. `GET /api/v1/superadmin/backup/operations/schedules`
- **Handler**: `SuperadminBackupOperationsQueryController.listSchedules`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using route-specific DTOs (`FullPlatformBackupRequestDto`, `ScheduleCreateRequestDto`, `ScheduleUpdateRequestDto`, `FilterDto`) and `ParseUUIDPipe` (`:id`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
