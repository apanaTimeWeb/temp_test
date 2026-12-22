# PublicAuth auth-password-reset Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Zero sibling imports across `backend-public-auth` or other role containers.

## Sub-modules
- `password-reset` (`POST /api/v1/auth/reset-password`, legacy alias `POST /auth/reset-password`)

## Emitted Domain Events (Runtime Dependencies)
- `AUTH.PASSWORD_RESET.COMPLETED` (v1, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → Redis Streams)
- `AUTH.PASSWORD_RESET.SESSIONS_REVOKED` (v1, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → Redis Streams)

## Consumed Domain Events
None.

## Database Tables & Ownership (Rule 39A)
- **Owned (`MASTER_DB`):** None (zero DDL migrations owned by `auth-password-reset`).
- **Authorized Same-DB Read/Consume (`MASTER_DB`):** `public.password_reset_otps` (owned by `auth-password-recovery`, requires `deleted_at` via `1796600000061`).
- **Core Host Tables Read/Written Transactionally (`MASTER_DB`):** `public.users`, `public.user_sessions`, `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys`.
- **Core Post-Commit Cache Invalidation:** `CoreAuthorizationContextService.invalidateUser(userId)` (safe non-fatal `try/catch`).
