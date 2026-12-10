# API & Core Contract: lockers-matrix

- Guarded by `AdminCoreJwtAuthGuard` + `AdminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
