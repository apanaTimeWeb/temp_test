# API & Core Contract: communication-whatsapp-logs

- Guarded by `ManagerJwtAuthGuard` + `ManagerRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
