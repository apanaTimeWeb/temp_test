# Superadmin superadmin-usage Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## usage-overview
- Contract file: `usage-overview/usage-overview-backend-contract.md`
- Routes: `GET /api/v1/superadmin/usage/overview`, `GET /api/v1/superadmin/usage/overview/summary`, `GET /api/v1/superadmin/usage/overview/libraries/:libraryId`, `GET /api/v1/superadmin/usage/overview/:libraryId`
- Emitted events: none

## usage-quota-requests
- Contract file: `usage-quota-requests/usage-quota-requests-backend-contract.md`
- Routes: `POST /api/v1/superadmin/usage/quota-requests/approve`, `POST /api/v1/superadmin/usage/quota-requests/:id/approve`, `POST /api/v1/superadmin/usage/quota-requests/reject`, `POST /api/v1/superadmin/usage/quota-requests/:id/reject`, `GET /api/v1/superadmin/usage/quota-requests`, `GET /api/v1/superadmin/usage/quota-requests/kpis`
- Emitted events: `USAGE.QUOTA_REQUEST.APPROVED`, `USAGE.QUOTA_REQUEST.REJECTED`
