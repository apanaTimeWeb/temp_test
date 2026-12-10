# API & Core Contract: members-group-admission

- Guarded by `ManagerJwtAuthGuard` + `ManagerRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
