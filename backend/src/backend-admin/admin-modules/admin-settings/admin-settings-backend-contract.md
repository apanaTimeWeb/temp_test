# Admin admin-settings Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## settings-branches
- Contract file: `settings-branches/settings-branches-backend-contract.md`
- Routes: `PUT /api/v1/admin/settings/branches/:branchId`, `GET /api/v1/admin/settings/branches`
- Emitted events: `ADMIN.SETTINGS_BRANCHES.UPDATED`

## settings-profile
- Contract file: `settings-profile/settings-profile-backend-contract.md`
- Routes: `PATCH /api/v1/admin/settings/profile`, `GET /api/v1/admin/settings/profile`
- Emitted events: `ADMIN.SETTINGS_PROFILE.UPDATED`

## settings-security
- Contract file: `settings-security/settings-security-backend-contract.md`
- Routes: `PUT /api/v1/admin/settings/security/policy`, `GET /api/v1/admin/settings/security/policy`, `GET /api/v1/admin/settings/security/fraud-alerts`
- Emitted events: `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`

## settings-support
- Contract file: `settings-support/settings-support-backend-contract.md`
- Routes: `POST /api/v1/admin/support`, `GET /api/v1/admin/support`, `GET /api/v1/admin/support/:id`
- Emitted events: `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`
