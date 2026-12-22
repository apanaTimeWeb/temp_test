# Admin communication-notification-center Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, helpers, or `@Module` from sibling or other-role sub-modules.**
   Consequence: Breaks Rule 0A.2 isolation and standalone repair guarantee.

2. **Never accept `javascript:`, `data:`, `vbscript:`, or protocol-relative `//` URLs in `actionLink`.**
   Consequence: Stored XSS / open-redirect vulnerability when notification cards render links.

3. **Never leave `RETURNING` subqueries unqualified (`b.library_id = library_id`).**
   Consequence: Cross-tenant branch name leak. Always qualify with `public.admin_notifications.*`.

4. **Never mutate `public.admin_notifications` without verified JWT `actorId` (`401`), `FOR UPDATE OF n` (on single-row read/dismiss), `public.audit_logs`, and `public.outbox_events` inside one transaction.**
   Consequence: Unaudited state changes, lost updates, or dropped domain events.

5. **Never reference a nonexistent `read_at` column on `public.admin_notifications`.**
   Consequence: Live PG `42703` crash (table uses `is_read` boolean + `updated_at`).

6. **Never rewrite applied migration `1796500000006-AdminCommunicationNotificationCenter-CreateTable.ts` (Rule 24).**
   Consequence: Breaks migration history across environments.

7. **Never emit inline event strings; use `ADMIN_NOTIFICATION_CENTER_EVENTS`.**
   Consequence: Breaks outbox relay and event registry contracts.

8. **Never leak raw ORM entities, PostgreSQL errors, or stack traces in HTTP responses or logs.**
   Consequence: Information disclosure and contract drift.
