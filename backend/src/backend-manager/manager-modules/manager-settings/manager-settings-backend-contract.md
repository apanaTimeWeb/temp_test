# Manager manager-settings Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## settings-branch-info
- Contract file: `settings-branch-info/settings-branch-info-backend-contract.md`
- Routes (2): `PATCH /api/v1/manager/settings/branch-info`, `GET /api/v1/manager/settings/branch-info`
- Registered emitted events: `ADMIN.SETTINGS_BRANCHES.UPDATED`

## settings-help-support
- Contract file: `settings-help-support/settings-help-support-backend-contract.md`
- Routes (5): `POST /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets/:id`, `GET /api/v1/manager/settings/help-support/announcements`, `GET /api/v1/manager/settings/help-support/system-status`
- Registered emitted events: `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`

## settings-security
- Contract file: `settings-security/settings-security-backend-contract.md`
- Routes (5): `PATCH /api/v1/manager/settings/security`, `PATCH /api/v1/manager/settings/security/password`, `DELETE /api/v1/manager/settings/security/sessions/:sessionId`, `POST /api/v1/manager/settings/security/sessions/revoke-others`, `GET /api/v1/manager/settings/security`
- Registered emitted events: `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`, `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`, `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`, `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED`
