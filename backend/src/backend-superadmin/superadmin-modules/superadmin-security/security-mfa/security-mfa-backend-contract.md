# Superadmin security-mfa Frozen API & Event Contract

Base path: `/superadmin/security/mfa` and `/api/v1/superadmin/security/mfa`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (6/6 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/security/mfa`
- **Handler**: `SuperadminSecurityMfaQueryController.getPolicy` -> `SuperadminSecurityMfaService.getPolicy()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **Behavior**: Strict read-only. Returns `404 Not Found` (`SECURITY.MFA.NOT_FOUND`) when no policy row exists; never auto-writes on GET.
- **RAG output**: Sanitized markdown projection via `mapMfaPolicyToRagMarkdown`.

### 2. `PUT /api/v1/superadmin/security/mfa`
- **Handler**: `SuperadminSecurityMfaCommandController.updatePolicy` -> `SuperadminSecurityMfaService.updatePolicy()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Validation**: `SuperadminSecurityMfaPolicySchema` (strict Zod DTO; `allowedMethods` min 1, `graceLogins` int 0..5).
- **Status**: `200 OK`

### 3. `GET /api/v1/superadmin/security/mfa/recovery-codes`
- **Handler**: `SuperadminSecurityMfaQueryController.getRecoveryCodes` -> `SuperadminSecurityMfaService.getRecoveryCodes()`
- **Status**: `200 OK` (returns `{ codes: [], generatedAt: '' }` if ungenerated).
- **Security Note (P1 Follow-up)**: Recovery codes are currently persisted and returned in plaintext JSONB to preserve existing frontend contract. Hashing at rest with show-once regeneration is tracked as a coordinated frontend/backend security decision.

### 4. `POST /api/v1/superadmin/security/mfa/recovery-codes/regenerate`
- **Handler**: `SuperadminSecurityMfaCommandController.regenerateRecoveryCodes` -> `SuperadminSecurityMfaService.regenerateRecoveryCodes()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Status**: `200 OK` (generates 10 fresh `crypto.randomBytes` codes, writes atomically with audit + outbox).

### 5. `GET /api/v1/superadmin/security/mfa/enrollments`
- **Handler**: `SuperadminSecurityMfaQueryController.listEnrollments` -> `SuperadminSecurityMfaService.listEnrollments()`
- **Query**: `page` (`1..10000`), `limit` (`1..100`), `role` (`All|SuperAdmin|Admin`), `search` (max 100 chars, LIKE-escaped).
- **Status**: `200 OK`

### 6. `POST /api/v1/superadmin/security/mfa/enrollments/:id/test-auth`
- **Handler**: `SuperadminSecurityMfaCommandController.dispatchTestAuth` -> `SuperadminSecurityMfaService.dispatchTestAuth()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Param**: `id` (trimmed non-empty string, max 128 chars).
- **Status**: `200 OK` or `404 Not Found` (`SECURITY.MFA.ENROLLMENT_NOT_FOUND`).

## Emitted Domain Events (Rule 50)
- `SECURITY.MFA.UPDATED`
- `SECURITY.MFA.RECOVERY_REGENERATED`
- `SECURITY.MFA.TEST_AUTH_CHALLENGED`

## Consumed Events
None declared.

## Active PostgreSQL Table
- `public.superadmin_security_mfa_policy_records` (active table with `policy_key` discriminator for policy, recovery codes, and enrollment rows).
- `public.superadmin_security_mfa_policies` (conditional write-blocked entity table from `1796477400004`, not written at runtime).
