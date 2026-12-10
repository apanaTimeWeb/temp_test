# API & Core Contract: plans-promotions

- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
