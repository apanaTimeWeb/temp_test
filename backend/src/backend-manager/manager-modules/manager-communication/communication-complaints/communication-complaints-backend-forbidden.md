# Manager communication-complaints Forbidden Operations

1. **DO NOT** write `'NORMAL'` to `admin_complaints.priority` or `'ESCALATED'` to `admin_complaints.status`; always map through `MANAGER_COMPLAINT_PRIORITY_TO_DB` (`NORMAL -> MEDIUM`) and handle `ESCALATED` via `is_escalated_to_hq = true` with explicit PG enum casts.
2. **DO NOT** expose `memberId`, `studentName`, `smartId`, or `studentPhone` when `anonymous = true` (in responses, `audit_logs`, or `outbox_events`).
3. **DO NOT** leak `studentPhone`, `phone`, `email`, or `libraryId` in `?format=rag` projections.
4. **DO NOT** accept `subject > 160` (live PG `varchar(160)`).
5. **DO NOT** hardcode `resolved_by = 'Manager'`; always record verified JWT `actorId`.
6. **DO NOT** use UTC `new Date().toISOString()` for `resolved_date`; use `resolveTenantBusinessDate()` (`libraries.timezone`).
7. **DO NOT** bypass JWT `libraryId`, `actorId`, or `branchId` scope; conflicting client `branchId` or cross-branch `memberId` must throw `403`.
8. **DO NOT** join `admin_members`, `admin_seats`, or `admin_shifts` without `branch_id` predicates.
9. **DO NOT** import sibling submodules or duplicate `admin_complaints` entity/migration DDL.
10. **DO NOT** exceed Rule 75 file line limits or use Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
