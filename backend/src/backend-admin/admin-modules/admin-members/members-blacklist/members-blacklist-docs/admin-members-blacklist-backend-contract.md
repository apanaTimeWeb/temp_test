# API & Core Contract: members-blacklist

- Guarded by `AdminCoreJwtAuthGuard` + `AdminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
