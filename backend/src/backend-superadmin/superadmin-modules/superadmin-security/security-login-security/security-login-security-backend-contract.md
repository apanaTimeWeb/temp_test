# Superadmin security-login-security Frozen API & Event Contract

Base path: `/api/v1/superadmin/security/login-security` (alias: `/superadmin/security/login-security`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/security/login-security`
- **Handler**: `SuperadminSecurityLoginSecurityQueryController.getPolicy` -> `SuperadminSecurityLoginSecurityService.getPolicy()`
- **Permission**: `superadmin.security.login.view`
- **Behavior**: Pure read (never auto-writes defaults on `GET`; returns `404` if unconfigured).
- **Query formats**: `json` (canonical `SuperadminResponseInterceptor` envelope), `rag` (sanitized Markdown via `mapLoginPolicyToRagMarkdown`).

### 2. `GET /api/v1/superadmin/security/login-security/locked-accounts`
- **Handler**: `SuperadminSecurityLoginSecurityQueryController.listLockedAccounts` -> `SuperadminSecurityLoginSecurityService.listLockedAccounts()`
- **Permission**: `superadmin.security.login.view`
- **Query params**: `page` (`1..10000`), `limit` (`1..100`).

### 3. `PUT /api/v1/superadmin/security/login-security`
- **Handler**: `SuperadminSecurityLoginSecurityCommandController.updatePolicy` -> `SuperadminSecurityLoginSecurityService.updatePolicy()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Optional UUID v4).
- **Permission**: `superadmin.security.login.update`

### 4. `POST /api/v1/superadmin/security/login-security/locked-accounts/:id/unlock`
- **Handler**: `SuperadminSecurityLoginSecurityCommandController.unlockAccount` -> `SuperadminSecurityLoginSecurityService.unlockAccount()`
- **Permission**: `superadmin.security.login.update`

### 5. `POST /api/v1/superadmin/security/login-security/locked-accounts/:id/recovery-link`
- **Handler**: `SuperadminSecurityLoginSecurityCommandController.sendRecoveryLink` -> `SuperadminSecurityLoginSecurityService.sendRecoveryLink()`
- **Permission**: `superadmin.security.login.update`

## Emitted Domain Events (Pending Host Registration in `src/core/event-registry.constants.ts`)
- `SECURITY.LOGIN_SECURITY.UPDATED`
- `SECURITY.LOGIN_SECURITY.ACCOUNT_UNLOCKED`
- `SECURITY.LOGIN_SECURITY.RECOVERY_DISPATCHED`

## Consumed Events
None declared.
