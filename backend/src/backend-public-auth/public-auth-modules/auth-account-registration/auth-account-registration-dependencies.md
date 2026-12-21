# PublicAuth auth-account-registration Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Zero sibling imports across `backend-public-auth` or other role containers.

## Sub-modules
- `account-registration` (`POST /api/v1/auth/signup`, legacy alias `POST /auth/signup`)

## Emitted Domain Events (Runtime Dependencies)
- `AUTH.REGISTRATION.CREATED` (v1, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → Redis Streams)

## Consumed Domain Events
None.

## Database Tables & Ownership (Rule 39A)
- **Owned (`MASTER_DB`):** `public.public_auth_registrations`
- **Core Host Tables Written Transactionally (`MASTER_DB`):** `public.users`, `public.role_user_assignments`, `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys`
- **Read-Only Lookup (`MASTER_DB`):** `public.roles` (`name = 'admin'`)
