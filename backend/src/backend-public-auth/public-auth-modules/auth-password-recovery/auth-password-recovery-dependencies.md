# PublicAuth auth-password-recovery Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Zero sibling imports across `backend-public-auth` or other role containers.

## Sub-modules
- `password-recovery` (`POST /api/v1/auth/forgot-password`, legacy alias `POST /auth/forgot-password`)

## Emitted Domain Events (Runtime Dependencies)
- `AUTH.PASSWORD_RECOVERY.OTP_ISSUED` (v1, registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, dispatched via `public.outbox_events` → Redis Streams)

## Consumed Domain Events
None.

## Database Tables & Ownership (Rule 39A)
- **Owned (`MASTER_DB`):** `public.password_reset_otps`
- **Core Host Tables Written Transactionally (`MASTER_DB`):** `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys` (incl. `actor_id = NULL` for unmatched accounts via `1796600000060`)
- **Read-Only Lookup (`MASTER_DB`):** `public.users` (`deleted_at IS NULL`, `$2 <> ''` phone guard)
