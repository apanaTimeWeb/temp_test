# Admin communication-notices Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, helpers, or `@Module` from sibling or other-role sub-modules.**
   Consequence: Breaks Rule 0A.2 isolation and standalone repair guarantee.

2. **Never send external WhatsApp/SMS/Email/Push network calls inside a PostgreSQL transaction.**
   Consequence: Holds row locks open and creates partial failure inconsistency. Always emit `COMMUNICATION.NOTICE.BROADCASTED` to `public.outbox_events` instead.

3. **Never leave `RETURNING` subqueries unqualified (`b.library_id = library_id`).**
   Consequence: Cross-tenant branch name leak. Always qualify with `public.admin_notices.*`.

4. **Never use host `CURRENT_DATE` for `activeOnly` or `String(date).slice(0, 10)` on `pg` `DATE` objects.**
   Consequence: Timezone drift around midnight IST/UTC and `"Thu Dec 31"` string corruption.

5. **Never mutate `public.admin_notices` without verified JWT `actorId` (`401`), `FOR UPDATE OF n` (on update/broadcast/delete), `public.audit_logs`, and `public.outbox_events` inside one transaction.**
   Consequence: Spoofed audit trail, lost updates, or dropped broadcast events.

6. **Never accept unallowlisted delivery channels or blank titles/messages.**
   Consequence: Broken relay workers and invalid notice rows.

7. **Never rewrite applied migration `1796500000005-AdminCommunicationNotices-CreateTable.ts` (Rule 24).**
   Consequence: Breaks migration history across environments.

8. **Never write directly to `public.admin_members` or `public.superadmin_communication_notices`.**
   Consequence: Breaks strict table ownership (read-only count on `public.admin_members` only).

9. **Never emit inline event strings; use `ADMIN_COMMUNICATION_NOTICES_EVENTS`.**
   Consequence: Breaks outbox relay and event registry contracts.

10. **Never leak raw ORM entities, PostgreSQL errors, or stack traces in responses or logs.**
    Consequence: Information disclosure and contract drift.
