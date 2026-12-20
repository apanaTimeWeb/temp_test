# Superadmin users-roles-permissions (& co-located users-security-accounts) Frozen API & Event Contract

Base paths: `/api/v1/superadmin/users/roles-permissions` & `/api/v1/superadmin/users/security-accounts` (also mounted without `/api/v1`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Envelope: `SuperadminResponseInterceptor` (skipped for `?format=rag`; `GET /users` already returns `{ success: true, data, ... }`)

## Public HTTP Endpoints (11 Routes)
### Roles & Permissions (5 Routes)
1. `GET /api/v1/superadmin/users/roles-permissions` — list roles (SQL pagination, `ESCAPE '\\'`, `Promise.all`, `?format=rag` PII-safe sanitized chunks). Perm: `superadmin.users.roles.view`.
2. `GET /api/v1/superadmin/users/roles-permissions/users` — security users directory projection (shared core `users`/`role_user_assignments`/`user_sessions`/`user_login_attempts`/`user_mfa_enrollments` + own lock/elevation tables). Perm: `superadmin.users.roles.view`.
3. `POST /api/v1/superadmin/users/roles-permissions` — create custom role (`INSERT ... DO NOTHING` `409` on conflict, `SuperadminIdempotencyInterceptor`). Perm: `superadmin.users.roles.create`.
4. `PUT /api/v1/superadmin/users/roles-permissions/matrix` — update role permissions matrix (`UPDATE ... WHERE deleted_at IS NULL` `404`, `SuperadminIdempotencyInterceptor`). Perm: `superadmin.users.roles.update`.
5. `DELETE /api/v1/superadmin/users/roles-permissions/:roleKey` — soft-delete custom role (system role immutable, `SuperadminIdempotencyInterceptor`). Perm: `superadmin.users.roles.update`.

### Security Accounts (6 Routes — all `SuperadminIdempotencyInterceptor`)
6. `POST /api/v1/superadmin/users/security-accounts/lock` — lock/unlock account (self-lock blocked, revokes active sessions on lock). Perm: `superadmin.users.security_accounts.lock`.
7. `POST /api/v1/superadmin/users/security-accounts/temp-elevation` — grant temporary role elevation (self-elevation blocked, `1..168h`). Perm: `superadmin.users.security_accounts.elevate`.
8. `POST /api/v1/superadmin/users/security-accounts/password-reset` — mark temporary password & emit outbox event. Perm: `superadmin.users.security_accounts.lock`.
9. `POST /api/v1/superadmin/users/security-accounts/reset-mfa` — reset active MFA enrollment. Perm: `superadmin.users.security_accounts.lock`.
10. `POST /api/v1/superadmin/users/security-accounts/sessions/revoke` — revoke single session (post-commit cache invalidation). Perm: `superadmin.users.security_accounts.lock`.
11. `POST /api/v1/superadmin/users/security-accounts/sessions/revoke-all` — revoke all active sessions (post-commit cache invalidation). Perm: `superadmin.users.security_accounts.lock`.

## Emitted Domain Events (Rule 50 — pending host `src/core/event-registry.constants.ts`)
- Roles: `USERS.ROLE.CREATED`, `USERS.ROLE.PERMISSIONS_UPDATED`, `USERS.ROLE.DELETED`
- Security Accounts: `USERS.SECURITY_ACCOUNT.LOCKED`, `USERS.SECURITY_ACCOUNT.UNLOCKED`, `USERS.SECURITY_ACCOUNT.ELEVATION_GRANTED`, `USERS.SECURITY_ACCOUNT.PASSWORD_RESET`, `USERS.SECURITY_ACCOUNT.MFA_RESET`, `USERS.SECURITY_ACCOUNT.SESSION_REVOKED`, `USERS.SECURITY_ACCOUNT.ALL_SESSIONS_REVOKED`

## Known Ownership / Architecture Notes
- Co-located `users-security-accounts.module.ts` resides in this directory (split follow-up if promoted).
- Both repositories perform scoped transactional writes to shared core tables (`public.roles`, `public.users`, `public.user_sessions`, `public.user_mfa_enrollments`, `public.user_login_attempts`).
