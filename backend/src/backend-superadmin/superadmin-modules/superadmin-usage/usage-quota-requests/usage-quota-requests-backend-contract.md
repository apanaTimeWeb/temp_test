# Superadmin usage-quota-requests Frozen API & Event Contract

Base path: `/api/v1/superadmin/usage/quota-requests` (also mounted at `/superadmin/usage/quota-requests`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Envelope: `SuperadminResponseInterceptor` (skipped for `?format=rag`)

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/usage/quota-requests/approve`
- **Handler**: `SuperadminUsageQuotaRequestsCommandController.approve` → `SuperadminUsageQuotaRequestsOrchestratorService.approve()`
- **Request Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.usage.quota_requests.approve`
- **Validated input**: `SuperadminUsageQuotaRequestApproveSchema` (strict Zod) & `SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto` (`class-validator`)
- **Status codes**: `201` Created, `400` Bad Request, `403` Forbidden, `404` Not Found, `409` Conflict (already reviewed)
- **Response Body**: `{ "success": true, "data": QuotaRequestRecord, "timestamp": "<iso>" }`

### 2. `POST /api/v1/superadmin/usage/quota-requests/:id/approve`
- **Handler**: `SuperadminUsageQuotaRequestsCommandController.approveById` → `SuperadminUsageQuotaRequestsOrchestratorService.approve()`
- **Request Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.usage.quota_requests.approve`
- **Input merge**: Safe plain-object copy stripping `__proto__`/`constructor`/`prototype`; route `:id` always overrides `requestId`.
- **Status codes**: `201`, `400`, `403`, `404`, `409`

### 3. `POST /api/v1/superadmin/usage/quota-requests/reject`
- **Handler**: `SuperadminUsageQuotaRequestsCommandController.reject` → `SuperadminUsageQuotaRequestsOrchestratorService.reject()`
- **Request Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.usage.quota_requests.reject`
- **Validated input**: `SuperadminUsageQuotaRequestRejectSchema` (strict Zod) & `SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto` (`class-validator`)
- **Status codes**: `201`, `400`, `403`, `404`, `409`

### 4. `POST /api/v1/superadmin/usage/quota-requests/:id/reject`
- **Handler**: `SuperadminUsageQuotaRequestsCommandController.rejectById` → `SuperadminUsageQuotaRequestsOrchestratorService.reject()`
- **Request Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.usage.quota_requests.reject`
- **Input merge**: Safe plain-object copy stripping `__proto__`/`constructor`/`prototype`; route `:id` always overrides `requestId`.
- **Status codes**: `201`, `400`, `403`, `404`, `409`

### 5. `GET /api/v1/superadmin/usage/quota-requests`
- **Handler**: `SuperadminUsageQuotaRequestsQueryController.list` → `SuperadminUsageQuotaRequestsOrchestratorService.list()`
- **Request Headers**: `Authorization: Bearer <jwt>`
- **Permission**: `superadmin.usage.quota_requests.view`
- **Query params**: `status`, `resourceType`, `search`, `page` (`1..10000`, default `1`), `limit` (`1..100`, default `20`), `format` (`json` | `rag`)
- **Status codes**: `200` OK, `400` Bad Request (invalid format), `403` Forbidden
- **Query formats**: `?format=rag` returns unwrapped PII-safe markdown RAG projection (`SuperadminUsageQuotaRequestsRagDocument`).

### 6. `GET /api/v1/superadmin/usage/quota-requests/kpis`
- **Handler**: `SuperadminUsageQuotaRequestsQueryController.kpis` → `SuperadminUsageQuotaRequestsOrchestratorService.kpis()`
- **Request Headers**: `Authorization: Bearer <jwt>`
- **Permission**: `superadmin.usage.quota_requests.view`
- **Status codes**: `200` OK, `403` Forbidden
- **Persistence**: SQL aggregate via `getKpisAsync()` (fallback to `computeKpis(allAsync())` only for minimal test doubles).

## Emitted Domain Events (Rule 50)
### `USAGE.QUOTA_REQUEST.APPROVED`
- Constant: `SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.APPROVED`
- Emitting path: `SuperadminUsageQuotaRequestsSearchRepository.saveAsync()` (`operation === 'APPROVE_QUOTA_REQUEST'`)
- Transport: Transactional insert into `public.outbox_events` (`event_type = $3::text`).
- Open follow-up: register in host `src/core/event-registry.constants.ts`.

### `USAGE.QUOTA_REQUEST.REJECTED`
- Constant: `SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.REJECTED`
- Emitting path: `SuperadminUsageQuotaRequestsSearchRepository.saveAsync()` (`operation === 'REJECT_QUOTA_REQUEST'`)
- Transport: Transactional insert into `public.outbox_events` (`event_type = $3::text`).
- Open follow-up: register in host `src/core/event-registry.constants.ts`.

## Consumed Events
None declared.

## Known Schema Note (P0-OWN / Migration Drift)
- Active runtime table: `public.superadmin_usage_quota_requests_records` (typed columns in live DB; `0` rows). Migration `1796479600011` created a legacy `payload JSONB` shape and was not rewritten (Rule 19).
- Conditional normalized table: `public.superadmin_usage_quota_requests` (`0` rows; read-only via `SuperadminUsageQuotaRequestsPendingReadRepository`).
