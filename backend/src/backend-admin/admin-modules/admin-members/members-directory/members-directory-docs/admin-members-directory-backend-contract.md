# API & Core Contract: members-directory

- Guarded by `AdminCoreJwtAuthGuard` + `AdminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
