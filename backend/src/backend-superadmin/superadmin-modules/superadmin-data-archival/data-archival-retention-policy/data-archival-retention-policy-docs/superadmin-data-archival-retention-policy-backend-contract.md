# API & Core Contract: data-archival-retention-policy

- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
