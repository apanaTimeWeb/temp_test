# Superadmin Data Domain Architecture Map

Aggregates the autonomous sub-modules mirroring `frontend_superadmin/superadmin_data`:
- `data-resilience-overview/`
- `data-resilience-posture/`
- `backup-operations/`
- `restore-operations/`
- `import-migration/`
- `export-management/`
- `data-archival-retention-policy/`

Domain root is strictly quarantined (`superadmin-data.module.ts` + domain documentation only; zero root business code or shared folders).
