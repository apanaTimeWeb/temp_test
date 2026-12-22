# password-recovery Frozen API & Event Contract

## `POST /auth/forgot-password`
- **Frontend Proxy Path**: `POST /api/auth/forgot-password` (`frontend/next.config.mjs` rewrites `/api/auth/:path*` → `${backendUrl}/auth/:path*`)
- **Headers**:
  - `Content-Type: application/json` (required)
  - `Idempotency-Key` or `X-Idempotency-Key`: `<UUIDv4>` (optional; if both are provided and differ, or if provided blank/non-UUIDv4, returns `400 VALIDATION.DTO.FAILED`)
  - `X-Request-Id`: `<UUIDv4>` (optional correlation ID echoed in response header & envelope and stored in `public.audit_logs.request_id`)
- **Request Body**: `{ "identity": "owner@takshila.org" }` (email or phone, max 255 chars)
- **Success (`200 OK`)**:
  - Replay response header: `X-Cache: IDEMPOTENCY_HIT`
  - Envelope: `{ "success": true, "message": "AUTH.PASSWORD_RECOVERY_ACCEPTED", "requestId": "<uuid>", "statusCode": 200, "data": { "accepted": true, "idempotencyKey": "<uuid> | null" } }`
  - Always identical for matched and unmatched accounts (anti-enumeration).
- **Errors**:
  - `400`: `VALIDATION.DTO.FAILED` (with `validationErrors[]` and `messageKey`)
  - `409`: `AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT` (same key reused with different canonical identity for a matched record)
  - `429`: `RATE_LIMIT.REQUEST.EXCEEDED` (enforced by host `CorePlatformIngressMiddleware`)
  - `500`: `AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED`
  - `503`: `AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE`

## Emitted Domain Events
- `AUTH.PASSWORD_RECOVERY.OTP_ISSUED` (version `1`, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → `AuthDomainOutboxDispatchService` → Redis Streams)
- Payload (zero raw OTP/email/phone): `{ "otpId": "<uuid>", "userId": "<uuid>", "channel": "EMAIL | PHONE", "expiresAt": "<iso8601>", "deliveryPending": true }`
