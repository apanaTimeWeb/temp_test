# Manager finance-auto-suspend Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, entities, or `@Module` of sibling sub-modules.**
2. **Never write `'AVAILABLE'` to `admin_seats.status`; live PG enum requires `'FREE'::public.admin_seats_status_enum`.**
3. **Never use `::double precision` float casts for `due_fee_minor`; always use `::bigint::text` + `parseSafeDueMinor()`.**
4. **Never use `CURRENT_DATE` or UTC `new Date()` for overdue/cutoff/filename logic; always use tenant business date (`public.libraries.timezone`).**
5. **Never skip `FOR UPDATE`, cross-branch `403` guard, `revision = revision + 1`, `audit_logs` (preserving `old_value.dueFeeMinorText`), or registered `FINANCE.AUTO_SUSPEND.*` `outbox_events`.**
6. **Never drop `dto.reason` silently on suspend/reinstate or expose `studentName`, `smartId`, `phone`, `name`, or `libraryId` in `?format=rag`.**
7. **Never export CSV without formula neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) or exceed the 1000-row safety cap.**
