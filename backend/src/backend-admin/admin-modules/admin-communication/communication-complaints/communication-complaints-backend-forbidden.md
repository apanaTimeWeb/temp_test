# Admin communication-complaints Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, helpers, or `@Module` from sibling or other-role sub-modules.**
   Consequence: Breaks Rule 0A.2 isolation and standalone repair guarantee.

2. **Never leave `RETURNING` subqueries unqualified (`b.library_id = library_id` or `b.id = branch_id`).**
   Consequence: Cross-tenant branch name leak. Always qualify with `public.admin_complaints.branch_id` and `public.admin_complaints.library_id`.

3. **Never trust client-supplied `resolvedBy`, `libraryId`, `actorId`, or `actorRole` for audit or authorization.**
   Consequence: Audit identity spoofing or tenant isolation bypass. Always use verified JWT `AdminTenantScope`.

4. **Never leak or search `member_id`, `student_name`, or `student_phone` when `anonymous = true`.**
   Consequence: Breaks anonymous whistleblower privacy invariant.

5. **Never expose `studentName`, `studentPhone`, `memberId`, or `resolvedBy` in `?format=rag` projections.**
   Consequence: PII leakage into RAG indexes.

6. **Never mutate `public.admin_complaints` without `FOR UPDATE OF c` (on update), `public.audit_logs`, and `public.outbox_events` inside one transaction.**
   Consequence: Lost updates, missing audit trail, or dropped domain events.

7. **Never use host `CURRENT_DATE` for `resolved_date`; always resolve tenant `libraries.timezone` (fallback `'Asia/Kolkata'`).**
   Consequence: Wrong resolution date around midnight IST/UTC boundary.

8. **Never rewrite applied migrations `1796500000004` or `1796600000003` (Rule 24).**
   Consequence: Breaks migration checksum/history across environments.

9. **Never emit inline event strings; use `ADMIN_COMMUNICATION_COMPLAINTS_EVENTS` (`COMMUNICATION.COMPLAINT.*`).**
   Consequence: Breaks outbox relay and event-registry contracts.

10. **Never leak raw ORM entities, PostgreSQL errors, or stack traces in HTTP responses or logs.**
    Consequence: Contract drift and information disclosure.
