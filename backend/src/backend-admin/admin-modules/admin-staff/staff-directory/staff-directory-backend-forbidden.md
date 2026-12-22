# Admin staff-directory Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, or `@Module` of siblings (`staff-attendance`, `staff-payroll`).** (Rule 0A.2)
2. **Never create `admin-staff/common/`, `admin-staff/shared/`, barrel re-exports, or loose business files.** (Rules 0A.2, 84)
3. **Never call repositories directly from controllers; route all calls through `AdminStaffDirectoryService`.** (Rules 7, 89)
4. **Never place SQL or `new Map()` business state inside services or controllers.** (Rules 7, 29, 89)
5. **Never skip verified JWT actor checks (`401`) on mutating routes.** (Rules 0G, 83)
6. **Never call `authContext.invalidateAllSessions()` for single-session revocation; always call targeted `invalidateSession(userId, sessionId)`.**
7. **Never log plaintext passwords, password hashes, or bank details in `audit_logs`, `outbox_events`, or RAG projections.**
8. **Never emit inline event strings; always use `ADMIN_STAFF_DIRECTORY_EVENTS` (`ADMIN.STAFF_DIRECTORY.*`, Rule 50) inside the DB transaction.**
9. **Never overwrite an existing platform user password during `provisionMasterUser`.**
