# API & Core Contract: members-new-admission

- Guarded by `ManagerJwtAuthGuard` + `ManagerRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
