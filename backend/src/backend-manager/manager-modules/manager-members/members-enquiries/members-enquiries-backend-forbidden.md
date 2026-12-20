# Manager members-enquiries Forbidden Practices

1. Never import sibling sub-modules (`members-alumni`, `members-directory`, `members-group-admission`, `members-id-card-generator`, `members-new-admission`, `members-referral-bonus`) or their services/DTOs/repositories (Rule 0A.2).
2. Never use relative imports, barrel `index.ts` files, `any`, `@ts-ignore`, `require()`, `console.*`, `process.env`, or raw numeric HTTP status codes.
3. Never trust client-supplied `libraryId` / `x-library-id` or let a branch-scoped JWT read/modify/delete enquiries or follow-ups from another branch (`403` required).
4. Never use server UTC clock directly for `enquiry_date`; always resolve tenant `businessDate` via `public.libraries.timezone`.
5. Never skip `FOR UPDATE`, `revision = revision + 1`, `deleted_at IS NULL`, `audit_logs`, or parameterized SQL (`$1..$N`).
6. Never emit unregistered event names (only `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`, `MEMBER.ENQUIRY.STATUS_UPDATED`).
7. Never expose PII (`name`, `phone`, `email`, `notes`, `libraryId`, secrets) in `?format=rag` responses or logs.
8. Never run inline DDL (`CREATE TABLE IF NOT EXISTS`) or write to tables outside `admin_enquiries`, `admin_enquiry_follow_ups`, `audit_logs`, and `outbox_events`.
9. Never use Devanagari script in locale JSONs (`hi/` uses simple Roman Hinglish) or leave empty locale files.
10. Never exceed the 200-line ceiling on non-test `.ts` files or omit the 2-line `// RESPONSIBILITY:` / `// FLOW:` header.
