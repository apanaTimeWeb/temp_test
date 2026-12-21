# account-registration Frozen API & Event Contract

## `POST /auth/signup`
- **Frontend Proxy Path**: `POST /api/auth/signup` (`frontend/next.config.mjs` rewrites `/api/auth/:path*` → `${backendUrl}/auth/:path*`)
- **Headers**:
  - `Content-Type: application/json` (required)
  - `Idempotency-Key` or `X-Idempotency-Key`: `<UUIDv4>` (recommended; if both are provided and differ, or if provided blank/non-UUIDv4, returns `400 VALIDATION.DTO.FAILED`)
  - `X-Request-Id`: `<UUIDv4>` (optional correlation ID echoed in response header & envelope and stored in `public.audit_logs.request_id`)
- **Request Body**:
  ```json
  {
    "ownerName": "Aarav Mehta",
    "libraryName": "Takshila Central Library",
    "email": "owner@takshila.org",
    "phone": "+91 9876543210",
    "password": "Password123"
  }
  ```
  (`confirmPassword` is client-only and rejected by `forbidNonWhitelisted`.)
- **Success (`201 Created`)**:
  - Replay response header: `X-Cache: IDEMPOTENCY_HIT` (`message: "AUTH.REGISTRATION_REPLAYED"`)
  - Envelope: `{ "success": true, "message": "AUTH.REGISTRATION_CREATED", "requestId": "<uuid>", "statusCode": 201, "data": { "registrationId": "<uuid>", "userId": "<uuid>", "ownerName": "string", "libraryName": "string", "email": "string", "phone": "+91XXXXXXXXXX", "status": "PENDING_WIZARD", "idempotencyKey": "string", "createdAt": "<iso8601>" } }`
- **Errors**:
  - `400`: `VALIDATION.DTO.FAILED` (with `validationErrors[]` and `messageKey`)
  - `409`: `AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED` / `AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED` / `AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT`
  - `429`: `RATE_LIMIT.REQUEST.EXCEEDED` (enforced by host `CorePlatformIngressMiddleware`)
  - `500`: `AUTH.REGISTRATION.ROLE_PROVISIONING_FAILED` / `AUTH.REGISTRATION.TRANSACTION_FAILED`
  - `503`: `AUTH.REGISTRATION.DATABASE_UNAVAILABLE`

## Emitted Domain Events
- `AUTH.REGISTRATION.CREATED` (version `1`, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → `AuthDomainOutboxDispatchService` → Redis Streams)
- Payload (PII-minimized): `{ "registrationId": "<uuid>", "userId": "<uuid>", "libraryName": "string" }`
