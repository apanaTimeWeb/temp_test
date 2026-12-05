# AI Repair Scope & Boundary Contract: api-rate-limits-policy

## 1. Allowed Writable Scope
Only `backend/src/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/**`; no sibling, host or frontend edits without approval.

## 2. Consumed Core Contracts (Budget <= 7)
See required-core-contracts.json; NOT_VERIFIED.

## 3. Local Offline Verification
Use Jest and TypeScript once implemented; pg-mem / Testcontainers PostgreSQL / mocked DataSource only. Current harness NOT_RUN; no release.
