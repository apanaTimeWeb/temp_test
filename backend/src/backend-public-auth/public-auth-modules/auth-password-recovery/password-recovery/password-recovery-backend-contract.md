# password-recovery Frozen API & Event Contract

## `POST /api/v1/auth/forgot-password`
- **Headers**: `Idempotency-Key: <uuid>` (optional)
- **Request**: `{ "identity": "string" }`
- **Success (`200 OK`)**: `{ "success": true, "message": "AUTH.PASSWORD_RECOVERY_ACCEPTED", "requestId": "<uuid>", "statusCode": 200, "data": { "accepted": true, "idempotencyKey": "string | null" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `503 AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE`.

## Emitted Domain Events
- `AUTH.PASSWORD_RECOVERY.OTP_ISSUED`
