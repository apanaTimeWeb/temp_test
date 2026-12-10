# API & Core Contract: analytics-platform-reports

- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
