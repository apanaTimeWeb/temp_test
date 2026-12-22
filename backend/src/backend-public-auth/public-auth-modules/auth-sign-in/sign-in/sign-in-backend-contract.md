# sign-in Frozen API & Event Contract

> Note (ADR-002): Actual NestJS controller mounts `@Controller('auth')` (proxied from frontend `/api/auth/*` via `frontend/next.config.mjs`). The `/api/v1` global prefix is deferred to host gateway configuration.

## `POST /auth/login`
- **Headers**: `Idempotency-Key` / `X-Idempotency-Key` (optional UUIDv4; mismatched or blank rejected with `400`), `X-Request-Id` (optional UUIDv4).
- **Replay Header**: `X-Cache: IDEMPOTENCY_HIT` when an existing committed response is replayed.
- **Request**: `{ "email": "string (trimmed, <=255)", "password": "string (<=255)", "role": "superadmin" | "admin" | "manager" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SIGN_IN_SUCCESS", "requestId": "<uuid>", "statusCode": 200, "data": { "sessionId": "<uuid>", "accessToken": "string", "refreshToken": "string", "userId": "<uuid>", "email": "string", "displayName": "string", "role": "string", "expiresAt": "<iso8601>", "refreshExpiresAt": "<iso8601>", "idempotencyKey": "string | null", "mustChangePassword": false } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.SIGN_IN.INVALID_CREDENTIALS`, `403 AUTH.SIGN_IN.ACCOUNT_INACTIVE` / `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED` (incl. suspended library), `409 AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT` (role, email, or password digest changed), `429 AUTH.SIGN_IN.ACCOUNT_LOCKED`, `500 AUTH.SIGN_IN.TRANSACTION_FAILED`, `503 AUTH.SIGN_IN.DATABASE_UNAVAILABLE`.

## `POST /auth/refresh`
- **Headers**: `Idempotency-Key` / `X-Idempotency-Key` (optional UUIDv4), `X-Request-Id` (optional UUIDv4).
- **Replay Header**: `X-Cache: IDEMPOTENCY_HIT`.
- **Request**: `{ "refreshToken": "string (trimmed, <=4096)" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SESSION_REFRESHED", "requestId": "<uuid>", "statusCode": 200, "data": { "sessionId": "<uuid>", "accessToken": "string", "refreshToken": "string", "userId": "<uuid>", "email": "string", "displayName": "string", "role": "string", "expiresAt": "<iso8601>", "refreshExpiresAt": "<iso8601>", "idempotencyKey": "string | null", "mustChangePassword": false } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.SIGN_IN.REFRESH_TOKEN_INVALID` / `AUTH.SIGN_IN.REFRESH_TOKEN_EXPIRED` / `AUTH.SIGN_IN.REFRESH_TOKEN_REVOKED` / `AUTH.SIGN_IN.REFRESH_TOKEN_REUSED`, `403 AUTH.SIGN_IN.ACCOUNT_INACTIVE` / `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED`, `409 AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT`, `429 RATE_LIMIT.REQUEST.EXCEEDED`, `500 AUTH.SIGN_IN.TRANSACTION_FAILED`, `503 AUTH.SIGN_IN.DATABASE_UNAVAILABLE`.

## `POST /auth/logout`
- **Headers**: `X-Request-Id` (optional UUIDv4).
- **Request**: `{ "refreshToken"?: "string (trimmed, <=4096)" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SESSION_REVOKED", "requestId": "<uuid>", "statusCode": 200, "data": { "signedOut": true } }`

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `AUTH.SIGN_IN.SESSION_CREATED`
- `AUTH.SIGN_IN.SESSION_REFRESHED`
- `AUTH.SIGN_IN.SESSION_REVOKED`
- `AUTH.SIGN_IN.LOGIN_FAILED` (stores `emailSha256`, zero raw email PII)
