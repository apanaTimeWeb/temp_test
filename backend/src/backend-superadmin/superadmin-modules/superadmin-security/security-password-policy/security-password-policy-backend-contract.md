# Superadmin security-password-policy Frozen API & Event Contract

Base path: `/superadmin/security/password-policy` and `/api/v1/superadmin/security/password-policy`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (2/2 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/security/password-policy`
- **Handler**: `SuperadminSecurityPasswordPolicyQueryController.getPolicy` -> `SuperadminSecurityPasswordPolicyService.getPolicy()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **Behavior**: Strict read-only. Returns `404 Not Found` (`SECURITY.PASSWORD_POLICY.NOT_FOUND`) when no policy row exists; never auto-writes on GET.
- **RAG output**: Sanitized markdown projection via `mapPasswordPolicyToRagMarkdown`.

### 2. `PUT /api/v1/superadmin/security/password-policy`
- **Handler**: `SuperadminSecurityPasswordPolicyCommandController.updatePolicy` -> `SuperadminSecurityPasswordPolicyService.updatePolicy()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Validation**: `SuperadminSecurityPasswordPolicySchema` (strict Zod DTO; `length` `8..128`, `expiry` `1..365`, `preventHistoryCount` `1..24`, `hashingAlgorithm` `Argon2id|bcrypt`).
- **Status**: `200 OK`

## Emitted Domain Events (Rule 50)
- `SECURITY.PASSWORD_POLICY.UPDATED`

## Consumed Events
None declared.

## Active PostgreSQL Table
- `public.superadmin_security_password_policy_records` (active table with `policy_key = 'default'`).
- `public.superadmin_security_password_policies` (conditional write-blocked entity table from `1796477400003`, not written at runtime).
