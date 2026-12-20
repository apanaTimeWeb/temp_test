# Manager settings-help-support Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or `@Module` from sibling sub-modules (`settings-branch-info`, `settings-security`).**
   Rule: `0A.2`, Gate 3.

2. **Never create `manager-settings/common/`, `manager-settings/shared/` or loose files at the domain root.**
   Rule: `0A.2`, Critical Structure Gate.

3. **Never pass unvalidated `status` or `priority` strings into PostgreSQL enums (`admin_support_tickets_status_enum`, `admin_support_tickets_priority_enum`).**
   Always validate against live PG labels and cast explicitly.
   Rule: `ADR-001`.

4. **Never bypass cross-branch isolation (`403 FORBIDDEN`) on `tickets`, `tickets/:id`, `POST /tickets`, or `announcements`.**
   Rule: `0G`, `83`.

5. **Never use PG server UTC `CURRENT_DATE` for announcement validity (`valid_till`).**
   Always resolve tenant `businessDate` from `public.libraries.timezone`.
   Rule: `66`.

6. **Never exceed live PG `admin_support_tickets.subject varchar(180)` or leak `libraryId`/PII in `?format=rag`.**
   Rule: `ADR-001`, `117`.
