# password-reset Frozen API & Event Contract

## `POST /auth/reset-password`
- **Frontend Proxy Path**: `POST /api/auth/reset-password` (`frontend/next.config.mjs` rewrites `/api/auth/:path*` → `${backendUrl}/auth/:path*`)
- **Headers**:
  - `Content-Type: application/json` (required)
  - `Idempotency-Key` or `X-Idempotency-Key`: `<UUIDv4>` (optional; if both are provided and differ, or if provided blank/non-UUIDv4, returns `400 VALIDATION.DTO.FAILED`)
  - `X-Request-Id`: `<UUIDv4>` (optional correlation ID echoed in response header & envelope and stored in `public.audit_logs.request_id`)
- **Request Body**: `{ "identity"?: "owner@takshila.org", "otp": "123456", "newPassword": "NewPassword123" }` (`confirmPassword` is client-only and rejected by `forbidNonWhitelisted`).
- **Success (`200 OK`)**:
  - Replay response header: `X-Cache: IDEMPOTENCY_HIT`
  - Envelope: `{ "success": true, "message": "AUTH.PASSWORD_RESET_SUCCESS", "requestId": "<uuid>", "statusCode": 200, "data": { "userId": "<uuid>", "sessionsRevoked": true, "idempotencyKey": "<uuid> | null" } }`
- **Errors**:
  - `400`: `VALIDATION.DTO.FAILED` (with `validationErrors[]` and `messageKey`)
  - `401`: `AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED` / `AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED`
  - `409`: `AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT`
  - `429`: `RATE_LIMIT.REQUEST.EXCEEDED` (enforced by host `CorePlatformIngressMiddleware`)
  - `500`: `AUTH.PASSWORD_RESET.TRANSACTION_FAILED`
  - `503`: `AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE`

## Emitted Domain Events
Both registered in `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`, version `1`):
- `AUTH.PASSWORD_RESET.COMPLETED`: `{ "userId": "<uuid>" }`
- `AUTH.PASSWORD_RESET.SESSIONS_REVOKED`: `{ "userId": "<uuid>", "reason": "PASSWORD_RESET" }`
