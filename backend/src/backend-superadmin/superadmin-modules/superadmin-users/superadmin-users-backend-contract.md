# Superadmin superadmin-users Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## users-directory
- Contract file: `users-directory/users-directory-backend-contract.md`
- Routes: `POST /api/v1/superadmin/users/directory`, `POST /api/v1/superadmin/users/directory/whatsapp-dispatch`, `GET /api/v1/superadmin/users/directory`
- Emitted events: `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`

## users-roles-permissions
- Contract file: `users-roles-permissions/users-roles-permissions-backend-contract.md`
- Routes: `POST /api/v1/superadmin/users/roles-permissions`, `PUT /api/v1/superadmin/users/roles-permissions/matrix`, `GET /api/v1/superadmin/users/roles-permissions`
- Emitted events: none

## users-security-accounts
- Contract file: `users-security-accounts/users-security-accounts-backend-contract.md`
- Routes: `POST /api/v1/superadmin/users/security-accounts/lock`, `POST /api/v1/superadmin/users/security-accounts/temp-elevation`
- Emitted events: none
