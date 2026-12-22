# Superadmin navigation-shell Frozen API & Event Contract

Base path: `/api/v1/superadmin/navigation/shell` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
1. `GET /api/v1/superadmin/navigation/shell/context` (`?format=json|rag`) — authenticated actor context, density preference, unread count, top 10 alerts.
2. `GET /api/v1/superadmin/navigation/shell/alerts` (`?page=1..10000&limit=1..50&format=json|rag`) — paginated active alerts ordered by `created_at DESC, id DESC`.
3. `PATCH /api/v1/superadmin/navigation/shell/preferences` (`Idempotency-Key` required) — updates `compact` / `comfortable` density.
4. `PATCH /api/v1/superadmin/navigation/shell/alerts/:id/read` (`Idempotency-Key` required) — marks one active alert read for the actor.
5. `POST /api/v1/superadmin/navigation/shell/alerts/read-all` (`Idempotency-Key` required) — marks all active unread alerts read for the actor.
6. `POST /api/v1/superadmin/navigation/shell/sign-out` (`Idempotency-Key` required) — revokes current session in `public.user_sessions` and invalidates auth cache.

## Emitted Domain Events (Transactional `public.outbox_events`)
- `NAVIGATION.SHELL.PREFERENCES_UPDATED`
- `NAVIGATION.SHELL.ALERT_READ`
- `NAVIGATION.SHELL.ALERTS_READ_ALL`
- `NAVIGATION.SHELL.SIGNED_OUT`

## Consumed Events
None declared.
