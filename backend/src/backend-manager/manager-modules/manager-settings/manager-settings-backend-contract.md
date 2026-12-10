# Manager manager-settings Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## settings-branch-info
- Contract file: `settings-branch-info/settings-branch-info-backend-contract.md`
- Routes: `PATCH /api/v1/manager/settings/branch-info`, `GET /api/v1/manager/settings/branch-info`
- Emitted events: none

## settings-help-support
- Contract file: `settings-help-support/settings-help-support-backend-contract.md`
- Routes: `POST /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets/:id`, `GET /api/v1/manager/settings/help-support/announcements`, `GET /api/v1/manager/settings/help-support/system-status`
- Emitted events: none

## settings-security
- Contract file: `settings-security/settings-security-backend-contract.md`
- Routes: `PATCH /api/v1/manager/settings/security`, `GET /api/v1/manager/settings/security`
- Emitted events: none
