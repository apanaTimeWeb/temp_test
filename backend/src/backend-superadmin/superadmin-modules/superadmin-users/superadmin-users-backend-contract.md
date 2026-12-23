# Superadmin superadmin-users Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## users-directory
- Contract file: `users-directory/users-directory-backend-contract.md`
- Routes (13): `GET /api/v1/superadmin/users/directory`, `GET /api/v1/superadmin/users/directory/libraries`, `POST /api/v1/superadmin/users/directory`, `POST /api/v1/superadmin/users/directory/whatsapp-dispatch`, `PATCH /api/v1/superadmin/users/directory/:id`, `PATCH /api/v1/superadmin/users/directory/:id/status`, `DELETE /api/v1/superadmin/users/directory/:id`, `GET /api/v1/superadmin/users/directory/:id/security`, `POST /api/v1/superadmin/users/directory/:id/lock`, `POST /api/v1/superadmin/users/directory/:id/reset-password`, `POST /api/v1/superadmin/users/directory/:id/reset-mfa`, `POST /api/v1/superadmin/users/directory/:id/sessions/revoke`, `POST /api/v1/superadmin/users/directory/:id/sessions/revoke-all`
- Emitted events: `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `IDENTITY.USER.DELETED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`, `USERS.SECURITY_ACCOUNT.LOCKED`, `USERS.SECURITY_ACCOUNT.UNLOCKED`, `USERS.SECURITY_ACCOUNT.PASSWORD_RESET`, `USERS.SECURITY_ACCOUNT.MFA_RESET`, `USERS.SECURITY_ACCOUNT.SESSION_REVOKED`, `USERS.SECURITY_ACCOUNT.ALL_SESSIONS_REVOKED`
- Note: Legacy sibling sub-modules `users-roles-permissions` and `users-security-accounts` were removed after consolidating live user security controls into `users-directory`. Historical migrations are archived in `backend/src/core/database/legacy-migrations/`.
