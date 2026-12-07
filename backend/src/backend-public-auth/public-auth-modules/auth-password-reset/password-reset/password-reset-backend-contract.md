# password-reset Frozen API & Event Contract

## `POST /api/v1/auth/reset-password`
- **Headers**: `Idempotency-Key: <uuid>` (optional)
- **Request**: `{ "otp": "123456", "newPassword": "string" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.PASSWORD_RESET_SUCCESS", "requestId": "<uuid>", "statusCode": 200, "data": { "userId": "<uuid>", "sessionsRevoked": true, "idempotencyKey": "string | null" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `401 AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED` / `OTP_ATTEMPTS_EXCEEDED`, `503 AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE`.

## Emitted Domain Events
- `AUTH.PASSWORD_RESET.COMPLETED`
- `AUTH.PASSWORD_RESET.SESSIONS_REVOKED`
