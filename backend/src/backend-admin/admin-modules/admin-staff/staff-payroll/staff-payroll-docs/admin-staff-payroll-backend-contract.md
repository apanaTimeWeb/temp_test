# API & Core Contract: staff-payroll

- Guarded by `AdminCoreJwtAuthGuard` + `AdminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
