# Manager manager-lockers Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## lockers-management
- Contract file: `lockers-management/lockers-management-backend-contract.md`
- Routes (6): `POST /api/v1/manager/lockers`, `POST /api/v1/manager/lockers/:lockerId/allot`, `PATCH /api/v1/manager/lockers/:lockerId/release`, `PATCH /api/v1/manager/lockers/:lockerId/report-lost-key`, `GET /api/v1/manager/lockers`, `GET /api/v1/manager/lockers/member-options`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`
