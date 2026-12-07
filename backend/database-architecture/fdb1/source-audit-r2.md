# F-DB1 R2 source-level audit

Status PARTIALLY_COMPLIANT. Reviewed all seven committed foundation source files by exact blob match against local copies. Scope only F-DB1. No new business tables or APIs.

## F-DB1-R2-01 — 0G/39
- Finding: Registry state can change during awaited connection open or queue wait.
- Status: REPAIRED_MOCK_TESTED
- Repair: Revalidate context and active registry identity/revision immediately before callback; release lease on rejection.
- File: src/core/database/data-source-router.ts
- Residual: Not atomic with future queries; adapter must enforce authorized query/transaction boundary and revocation.

## F-DB1-R2-02 — 39/63
- Finding: Full cache refused new tenants even with idle pools.
- Status: REPAIRED_MOCK_TESTED
- Repair: Evict least-recently-used idle pool only when capacity reached; reject when all are leased.
- File: src/core/database/data-source-router.ts
- Residual: Process-local budget; global replicas, timed shutdown and actual driver cancellation remain.

## F-DB1-R2-03 — 0G
- Finding: Truthiness authorization result accepted and arbitrary extra claims retained.
- Status: REPAIRED_MOCK_TESTED
- Repair: Require exact true authorization; whitelist verified claims before trusted context construction.
- File: src/core/database/tenant-context.ts
- Residual: Real JWT verification, server-side RBAC/revocation still absent.

## F-DB1-R2-04 — 39A
- Finding: Registry transition did not compare database identity; mutable store record could change while awaiting owner lookup; truthy CAS accepted.
- Status: REPAIRED_MOCK_TESTED
- Repair: Snapshot store record, compare identity, require exact true CAS.
- File: src/core/database/tenant-registry.ts
- Residual: Store must enforce atomic uniqueness and CAS/audit in real MASTER_DB.

## F-DB1-R2-05 — 89/58
- Finding: Base types are not TypeORM decorated entities.
- Status: BLOCKED_DEPENDENCY_APPROVAL

## F-DB1-R2-06 — 0G/63
- Finding: Real scoped read/write AST adapter, master authorization and transaction deadlines absent; callback must not escape source lifetime.
- Status: BLOCKED_REAL_ADAPTER_AND_HOST_CONTRACT

## F-DB1-R2-07 — 24/39
- Finding: Migration port has no actual distributed lock, persistent manifest, version verification or DDL; cleanup failure may mask original error.
- Status: OPEN_REAL_ADAPTER_AND_RECOVERY_TESTS

## F-DB1-R2-08 — 77/90
- Finding: Backend package manifest, lockfile and real dependency audit absent.
- Status: BLOCKED_APPROVAL

## Runtime gate
Native mock-port smoke suite 19/19 PASS; strict TypeScript PASS. Real adapter tests NOT_RUN. No approval to add packages inferred. Real driver setup and all physical schema changes remain blocked.
