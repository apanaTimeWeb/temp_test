# PublicAuth auth-sign-in Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Zero sibling imports across `backend-public-auth` or other role containers.

## Sub-modules
- `sign-in` (`POST /api/v1/auth/login`, `/refresh`, `/logout`; legacy alias `POST /auth/*`)

## Emitted Domain Events (Runtime Dependencies)
- `AUTH.SIGN_IN.SESSION_CREATED` (v1, registered in `src/core/event-registry.constants.ts`)
- `AUTH.SIGN_IN.SESSION_REFRESHED` (v1, registered in `src/core/event-registry.constants.ts`)
- `AUTH.SIGN_IN.SESSION_REVOKED` (v1, registered in `src/core/event-registry.constants.ts`)
- `AUTH.SIGN_IN.LOGIN_FAILED` (v1, registered in `src/core/event-registry.constants.ts`; PII-scrubbed `emailSha256`)

## Consumed Domain Events
None.

## Database Tables & Ownership (Rule 39A)
- **Owned (`MASTER_DB`):** None (zero DDL migrations owned by `auth-sign-in`).
- **Core Host Tables Read/Written (`MASTER_DB`):** `public.users`, `public.roles`, `public.role_user_assignments`, `public.permissions`, `public.permission_role_assignments`, `public.libraries`, `public.user_sessions`, `public.user_login_attempts`, `public.idempotency_keys`, `public.outbox_events`, `public.audit_logs`.
- **Core Cache Integration:** `CoreAuthorizationContextService` (`warmAfterLogin` post-commit, `invalidateSession` on logout/reuse revocation).
