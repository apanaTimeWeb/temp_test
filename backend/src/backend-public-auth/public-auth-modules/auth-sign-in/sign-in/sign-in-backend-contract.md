# sign-in Frozen API & Event Contract

## `POST /api/v1/auth/login`
- **Headers**: `Idempotency-Key: <uuid>` (optional)
- **Request**: `{ "email": "string", "password": "string", "role": "superadmin" | "admin" | "manager" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.SIGN_IN_SUCCESS", "requestId": "<uuid>", "statusCode": 200, "data": { "sessionId": "<uuid>", "userId": "<uuid>", "email": "string", "displayName": "string", "role": "string", "expiresAt": "<iso8601>", "idempotencyKey": "string | null" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.SIGN_IN.INVALID_CREDENTIALS`, `403 AUTH.SIGN_IN.ACCOUNT_INACTIVE` / `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED`, `429 AUTH.SIGN_IN.ACCOUNT_LOCKED`, `503 AUTH.SIGN_IN.DATABASE_UNAVAILABLE`.

## Emitted Domain Events
- `AUTH.SIGN_IN.SESSION_CREATED`
- `AUTH.SIGN_IN.LOGIN_FAILED`
