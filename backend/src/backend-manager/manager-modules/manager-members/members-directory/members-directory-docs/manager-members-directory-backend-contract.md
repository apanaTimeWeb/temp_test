# API & Core Contract: members-directory

- Guarded by `ManagerJwtAuthGuard` + `ManagerRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
