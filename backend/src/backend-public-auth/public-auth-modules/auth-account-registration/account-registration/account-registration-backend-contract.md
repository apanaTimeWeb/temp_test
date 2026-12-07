# account-registration Frozen API & Event Contract

## `POST /api/v1/auth/signup`
- **Headers**: `Idempotency-Key: <uuid>` (recommended)
- **Request**: `{ "ownerName": "string", "libraryName": "string", "email": "string", "phone": "+91 9876543210", "password": "string" }`
- **Success (`201 Created`)**: `{ "success": true, "message": "AUTH.REGISTRATION_CREATED", "requestId": "<uuid>", "statusCode": 201, "data": { "registrationId": "<uuid>", "userId": "<uuid>", "ownerName": "string", "libraryName": "string", "email": "string", "phone": "string", "status": "PENDING_WIZARD", "idempotencyKey": "string", "createdAt": "<iso8601>" } }`
- **Errors**: `400 VALIDATION.DTO.FAILED`, `409 AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED` / `PHONE_ALREADY_REGISTERED`, `503 AUTH.REGISTRATION.DATABASE_UNAVAILABLE`.

## Emitted Domain Events
- `AUTH.REGISTRATION.CREATED`
