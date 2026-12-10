# API & Core Contract: billing-transactions-ledger

- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
