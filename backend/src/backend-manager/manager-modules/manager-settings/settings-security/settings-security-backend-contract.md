# Manager settings-security Frozen API & Event Contract

Base path: `/api/v1/manager/settings/security` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

All 5 routes derive `libraryId`, `actorId`, `actorBranchId`, `actorRole`, and `sessionId` strictly from verified JWT context. Branch-scoped callers attempting cross-branch overview/policy calls receive `403 FORBIDDEN`. All 4 mutation routes apply `IdempotencyInterceptor`, write atomic redacted `public.audit_logs`, and emit registered `outbox_events`.

## Public HTTP Endpoints (5/5)

### 1. `GET /api/v1/manager/settings/security`
- **Handler**: `ManagerSettingsSecurityQueryController.getSecurityOverview` → `ManagerSettingsSecurityService.getSecurityOverview()`
- **Query DTO**: `ManagerSettingsSecurityQueryDto` (`branchId?`, `page`, `limit`, `format?: json|rag`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSettingsSecurityOverviewDomain>` or deeply redacted envelope RAG projection (`profile`, `twoFactor`, `activeSessions`, `loginHistory`, `secretKey`, `qrPayload`, `ip`, `ipAddress`, `email`, `phone`, `libraryId` scrubbed).

### 2. `PATCH /api/v1/manager/settings/security`
- **Handler**: `ManagerSettingsSecurityCommandController.updateSecurityPolicy` → `ManagerSettingsSecurityService.updateSecurityPolicy()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `UpdateManagerSecurityPolicyDto` (`mfaRequired?`, `twoFactorEnabled?`, `branchId?`, `sessionTimeoutMinutes?: 5..1440`)
- **Response**: `200 OK`, increments `admin_security_policies.revision`, generates cryptographically random Base32 TOTP secret only on new enrollment, emits `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`.

### 3. `PATCH /api/v1/manager/settings/security/password`
- **Handler**: `ManagerSettingsSecurityCommandController.changePassword` → `ManagerSettingsSecurityService.changePassword()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `ChangeManagerPasswordDto` (`currentPassword`, `newPassword`, `confirmPassword`)
- **Response**: `200 OK`, `{ updated: true, mustChangePassword: false }`. Verifies scrypt hash with `timingSafeEqual`, bumps `users.revision`, writes redacted audit/outbox (`ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`), and invalidates cached auth context AFTER commit.

### 4. `DELETE /api/v1/manager/settings/security/sessions/:sessionId`
- **Handler**: `ManagerSettingsSecurityCommandController.revokeSession` → `ManagerSettingsSecurityService.revokeSession()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Param**: `sessionId` (`ParseUUIDPipe`)
- **Response**: `200 OK`, `{ revokedSessionId }`. Emits `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED` and invalidates session cache AFTER commit.

### 5. `POST /api/v1/manager/settings/security/sessions/revoke-others`
- **Handler**: `ManagerSettingsSecurityCommandController.revokeOtherSessions` → `ManagerSettingsSecurityService.revokeOtherSessions()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Response**: `200 OK`, `{ revokedCount }`. Emits `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED` and invalidates user auth cache AFTER commit.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`
- `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED`
- `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`
- `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`

## Consumed Events
None declared.
