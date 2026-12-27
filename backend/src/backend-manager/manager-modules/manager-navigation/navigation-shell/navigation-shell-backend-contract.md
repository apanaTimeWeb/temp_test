# Manager navigation-shell Frozen API & Event Contract

## Public HTTP Endpoints (5/5)

### 1. `GET /api/v1/manager/navigation/notifications`
- Query: optional `branchId` (UUID), optional `format` (`json` | `rag`).
- Returns `ApiSuccess<ManagerNavigationNotificationItem[]>` (or `text/markdown` when `format=rag`).

### 2. `PATCH /api/v1/manager/navigation/notifications/:id/read`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>`.
- Returns `ApiSuccess<{ id: string }>` (`404` when absent, dismissed, or out of scope).

### 3. `POST /api/v1/manager/navigation/notifications/clear-all`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>`.
- Query: optional `branchId` (UUID).
- Returns `ApiSuccess<{ cleared: boolean; updatedCount: number }>`.

### 4. `GET /api/v1/manager/navigation/profile`
- Headers: `Authorization: Bearer <jwt>`.
- Query: optional `format` (`json` | `rag`).
- Returns `ApiSuccess<ManagerNavigationProfileData>` (`404` if inactive or outside library/branch assignment).

### 5. `GET /api/v1/manager/navigation/entitlements`
- Headers: `Authorization: Bearer <jwt>`. Response header: `Cache-Control: no-store`.
- Query: optional `branchId` (UUID), optional `format` (`json` | `rag`).
- Returns `ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>`.

## Emitted / Consumed Domain Events
- None.
