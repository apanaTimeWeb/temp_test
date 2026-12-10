# API & Core Contract: security-ip-firewall

- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`.
- Mutations require `Idempotency-Key` header.
- Queries support `?format=rag`.
