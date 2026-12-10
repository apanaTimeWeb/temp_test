# Manager manager-lockers Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## lockers-management
- Contract file: `lockers-management/lockers-management-backend-contract.md`
- Routes: `POST /api/v1/manager/lockers/:lockerId/allot`, `PATCH /api/v1/manager/lockers/:lockerId/release`, `PATCH /api/v1/manager/lockers/:lockerId/report-lost-key`, `GET /api/v1/manager/lockers`
- Emitted events: `manager.lockers.allotted`, `manager.lockers.released`, `manager.lockers.lost_key_reported`
