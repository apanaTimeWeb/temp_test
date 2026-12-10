# API & Core Contract: dashboard-reports

- Guarded by `ManagerJwtAuthGuard` + `ManagerRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
