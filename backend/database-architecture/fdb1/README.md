# RBG F-DB1 — executable foundation subset

Status: PARTIALLY_COMPLIANT, not closed. Seven TypeScript files and one smoke harness implemented in the authorized shared core boundary. No Superadmin business entities or existing frontend paths modified. See work-package ledger, ownership decisions and dependency approval register.

## Reproduce
From backend/ on Node 22.16.0: `node --experimental-transform-types tests/fdb1/foundation-smoke.ts`. Strict TS command and exact local toolchain recorded in test-evidence.json. Native smoke suite is supplementary; required Jest and PostgreSQL tests are NOT_RUN.

## Integration gate
The newly defined internal ports (MasterRegistryStore, TenantAuthPort, DataSourceFactory, ScopedReadPort, MigrationPort) must be bound to approved real adapters. Do not use test doubles in production. Persistent database owner uniqueness and CAS/audit atomicity are required, as is parameter-bound AND of every tenant predicate. Trusted master access is host-only. Router budget is per process; enforce cluster-wide budget and actual driver timeouts before release. Ensure no DataSource escapes callback lifetime; revalidate actual auth and scope at query/mutation boundaries. Provide distributed exclusivity and exact migration version verification. No production migration or package installation performed.
