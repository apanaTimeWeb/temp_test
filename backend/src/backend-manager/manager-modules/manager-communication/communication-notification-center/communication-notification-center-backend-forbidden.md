# Manager communication-notification-center Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs, entities, or the `@Module` of sibling sub-modules (`communication-complaints`, `communication-whatsapp-logs`, `communication-whatsapp-templates`).**
   Consequence: Breaks autonomous sub-module isolation (Rule 0A.2, Gate 3).

2. **Never create `manager-communication/common/`, `manager-communication/shared/`, barrels (`index.ts`), or loose business files at domain/feature root.**
   Consequence: Re-introduces hidden coupling and violates Rule 0A.2 / Rule 84.

3. **Never call repositories directly from controllers or write SQL inside services/controllers.**
   Consequence: Skips validation, branch scoping, transactions, `audit_logs`, and `outbox_events` (Rules 7, 8, 89).

4. **Never trust `libraryId`, `actorId`, or `actorBranchId` from request body/query for authorization.**
   Consequence: Enables cross-tenant or cross-branch privilege escalation (Rules 0G, 83).

5. **Never write to sibling-owned tables (`admin_members`, `admin_seats`, `admin_whatsapp_templates`, `branches`); only authorized same-DB reads with `deleted_at IS NULL` and `library_id` scope are allowed.**
   Consequence: Violates strict single-writer ownership (Rule 0A.2, Rule 38).

6. **Never drop `Idempotency-Key` protection on `POST /`, `PATCH /:id/read`, `POST /clear-all`, or `DELETE /:id`.**
   Consequence: Retries can duplicate notifications or double-audit mutations (Rule 103).

7. **Never expose `phone`, `email`, `recipient`, `title`, `name`, `memberCode`, or `libraryId` in `?format=rag` metadata or omit the `ApiSuccess` envelope on RAG responses.**
   Consequence: Leaks PII to AI/RAG pipelines and breaks envelope contract (Rules 28, 35, 117).

8. **Never swallow DB errors into empty arrays, zeros, or fake `success: true`, and never emit unregistered event strings into `outbox_events`.**
   Consequence: Corrupts operational state and violates event registry governance (Rules 49, 64).
