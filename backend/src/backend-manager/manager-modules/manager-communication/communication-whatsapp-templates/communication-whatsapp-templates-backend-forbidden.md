# Manager communication-whatsapp-templates Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, entities, or `@Module` of sibling sub-modules (`communication-complaints`, `communication-notification-center`, `communication-whatsapp-logs`).**
2. **Never place SQL in services/controllers or bypass the service layer.**
3. **Never use `MANAGER_COMMUNICATION_READ` rate tier on `PATCH /:id` or `POST /:id/test` mutations.**
4. **Never trust client `branchId` or `libraryId` for authorization; always verify `branches` ownership and JWT `actorBranchId` scope.**
5. **Never skip `FOR UPDATE`, explicit PG enum casts (`admin_whatsapp_templates_dispatch_mode_enum`, `admin_whatsapp_logs_status_enum`), redacted `audit_logs`, or registered `outbox_events`.**
6. **Never drop `Idempotency-Key` protection on `PATCH /:id` or `POST /:id/test`.**
7. **Never expose `studentName`, `renderedPreview`, `phone`, `email`, or `libraryId` in `?format=rag` metadata or raw phone numbers in `audit_logs`.**
