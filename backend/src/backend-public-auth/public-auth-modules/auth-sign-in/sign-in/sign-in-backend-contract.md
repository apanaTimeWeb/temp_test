# sign-in Frozen API & Event Contract

## `POST /api/v1/auth/login`
- **Headers**: `Idempotency-Key: <uuid>` (optional)
- **Request**: `{ "email": "string", "password": "string", "role": "superadmin" | "admin" | "manager" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SIGN_IN_SUCCESS", "requestId": "<uuid>", "statusCode": 200, "data": { "sessionId": "<uuid>", "accessToken": "string", "refreshToken": "string", "userId": "<uuid>", "email": "string", "displayName": "string", "role": "string", "expiresAt": "<iso8601>", "refreshExpiresAt": "<iso8601>", "idempotencyKey": "string | null" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.SIGN_IN.INVALID_CREDENTIALS`, `403 AUTH.SIGN_IN.ACCOUNT_INACTIVE` / `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED`, `429 AUTH.SIGN_IN.ACCOUNT_LOCKED`, `503 AUTH.SIGN_IN.DATABASE_UNAVAILABLE`.

## `POST /api/v1/auth/refresh`
- **Headers**: `Idempotency-Key: <uuid>` (optional)
- **Request**: `{ "refreshToken": "string" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SESSION_REFRESHED", "requestId": "<uuid>", "statusCode": 200, "data": { "sessionId": "<uuid>", "accessToken": "string", "refreshToken": "string", "userId": "<uuid>", "email": "string", "displayName": "string", "role": "string", "expiresAt": "<iso8601>", "refreshExpiresAt": "<iso8601>", "idempotencyKey": "string | null" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.SIGN_IN.REFRESH_TOKEN_INVALID` / `AUTH.SIGN_IN.REFRESH_TOKEN_EXPIRED` / `AUTH.SIGN_IN.REFRESH_TOKEN_REVOKED` / `AUTH.SIGN_IN.REFRESH_TOKEN_REUSED`, `403 AUTH.SIGN_IN.ACCOUNT_INACTIVE` / `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED`, `409 AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT`, `503 AUTH.SIGN_IN.DATABASE_UNAVAILABLE`.

## `POST /api/v1/auth/logout`
- **Request**: `{ "refreshToken"?: "string" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SESSION_REVOKED", "requestId": "<uuid>", "statusCode": 200, "data": { "signedOut": true } }`

## Emitted Domain Events
- `AUTH.SIGN_IN.SESSION_CREATED`
- `AUTH.SIGN_IN.SESSION_REFRESHED`
- `AUTH.SIGN_IN.SESSION_REVOKED`
- `AUTH.SIGN_IN.LOGIN_FAILED`
