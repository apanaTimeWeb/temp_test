# Superadmin superadmin-branches Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## branches-overview
- Contract file: `branches-overview/branches-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/branches`, `POST /api/v1/superadmin/branches/close`, `POST /api/v1/superadmin/branches/transfer-manager`, `GET /api/v1/superadmin/branches`
- Emitted events: `BRANCHES.BRANCH.CREATED`, `BRANCHES.BRANCH.UPDATED`, `BRANCHES.BRANCH.STATUS_CHANGED`, `BRANCHES.BRANCH.CLOSED`, `BRANCHES.BRANCH.RESTORED`, `BRANCHES.MANAGER.TRANSFERRED`
