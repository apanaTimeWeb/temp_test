# Superadmin superadmin-branches Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## branches-overview
- Contract file: `branches-overview/branches-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/branches`, `POST /api/v1/superadmin/branches/close`, `PATCH /api/v1/superadmin/branches/:id`, `PATCH /api/v1/superadmin/branches/:id/status`, `GET /api/v1/superadmin/branches`, `GET /api/v1/superadmin/branches/libraries`, `GET /api/v1/superadmin/branches/:id/audit-logs`
- Emitted events: `BRANCHES.BRANCH.CREATED`, `BRANCHES.BRANCH.UPDATED`, `BRANCHES.BRANCH.STATUS_CHANGED`, `BRANCHES.BRANCH.CLOSED`, `BRANCHES.BRANCH.RESTORED`
