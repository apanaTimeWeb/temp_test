# Superadmin Data Domain Forbidden Invariants

1. Zero root business logic, services, or controllers in `superadmin-data/`.
2. Zero cross-submodule imports between sibling sub-modules (`backup-operations`, `restore-operations`, `import-migration`, `export-management`, `data-archival-retention-policy`, `data-resilience-overview`, `data-resilience-posture`).
3. Zero shared `common/` or `shared/` folders at domain root (Strict WET).
4. Never weaken `libraryId` / RBAC / checksum verification or introduce runtime `ensureTables()`.
5. Never expose raw database dumps without authorized pre-signed export controls.
