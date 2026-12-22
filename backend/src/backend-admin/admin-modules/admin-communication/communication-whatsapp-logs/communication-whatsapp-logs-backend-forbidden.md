# Admin communication-whatsapp-logs Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, helpers, or `@Module` from sibling or other-role sub-modules.**
   Consequence: Breaks Rule 0A.2 isolation and standalone repair guarantee.

2. **Never expose `recipientPhone`, `studentName`, `memberId`, or `messageContent` in `?format=rag` projections.**
   Consequence: Severe PII and private message leakage into RAG indexes.

3. **Never write raw phone numbers or full message bodies into `public.audit_logs` or `public.outbox_events`.**
   Consequence: Duplicates PII across audit/event streams; always use `maskPhoneForAudit` (`***3210`).

4. **Never leave `RETURNING` subqueries unqualified (`b.library_id = library_id`).**
   Consequence: Cross-tenant branch/member name leak. Always qualify with `public.admin_whatsapp_logs.*`.

5. **Never filter `dateFrom`/`dateTo` using host `l.created_at::date` without tenant timezone conversion.**
   Consequence: Wrong date buckets around midnight IST/UTC boundary.

6. **Never mutate `public.admin_whatsapp_logs` without verified JWT `actorId` (`401`), `FOR UPDATE OF l` (on status update), `public.audit_logs`, and `public.outbox_events` inside one transaction.**
   Consequence: Unaudited delivery state changes or dropped events.

7. **Never rewrite applied migration `1796500000007-AdminCommunicationWhatsappLogs-CreateTable.ts` (Rule 24).**
   Consequence: Breaks migration history across environments.

8. **Never write directly to `public.admin_members` (read-only name join only).**
   Consequence: Breaks strict table ownership.

9. **Never emit inline event strings; use `ADMIN_WA_LOGS_EVENTS`.**
   Consequence: Breaks outbox relay and event registry contracts.

10. **Never leak raw ORM entities, PostgreSQL errors, or stack traces in HTTP responses or logs.**
    Consequence: Information disclosure and contract drift.
