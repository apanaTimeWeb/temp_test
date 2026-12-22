# Manager communication-whatsapp-logs Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, entities, or `@Module` of sibling sub-modules (`communication-complaints`, `communication-notification-center`, `communication-whatsapp-templates`).**
2. **Never place SQL inside services/controllers or call repositories directly from controllers.**
3. **Never trust client `libraryId`, `actorId`, or `actorBranchId` for authorization; always enforce verified JWT scope and `branches` ownership.**
4. **Never write to sibling tables (`admin_members`, `branches`, `libraries`); only authorized same-DB reads with `deleted_at IS NULL` and `branch_id` predicates.**
5. **Never skip `FOR UPDATE`, explicit `::public.admin_whatsapp_logs_status_enum` cast, redacted `audit_logs`, or registered `outbox_events` on `POST /:id/resend`.**
6. **Never drop `Idempotency-Key` protection on `POST /:id/resend`.**
7. **Never expose `recipientPhone`, `studentName`, `messageContent`, `phone`, `email`, or `libraryId` in `?format=rag` metadata or raw phone numbers in `audit_logs`.**
8. **Never export CSV without spreadsheet formula neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) or drop the 1000-row safety cap.**
