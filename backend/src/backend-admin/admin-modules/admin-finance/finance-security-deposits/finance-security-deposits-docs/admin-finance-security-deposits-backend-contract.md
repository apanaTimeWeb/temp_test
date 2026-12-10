# API & Core Contract: finance-security-deposits

- Guarded by `AdminCoreJwtAuthGuard` + `AdminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
