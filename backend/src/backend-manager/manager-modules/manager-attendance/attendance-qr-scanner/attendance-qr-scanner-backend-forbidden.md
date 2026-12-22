# Manager attendance-qr-scanner Forbidden Operations

1. **DO NOT** use `FOR UPDATE` on an outer-joined query without `OF m` (PostgreSQL `0A000` error).
2. **DO NOT** use `CURRENT_DATE`, `now.toISOString()`, or server-local `getHours()` for early-shift checks; always use `resolveTenantBusinessClock()`.
3. **DO NOT** derive `action` from `r.status === 'CHECKED_OUT'`; always derive from `out_time`.
4. **DO NOT** bypass JWT `libraryId`, `actorId`, or `branchId` scope; client `branchId` conflicting with JWT `branchId` must throw `403`.
5. **DO NOT** join `admin_members`, `admin_shifts`, or `admin_seats` without `branch_id` predicates.
6. **DO NOT** write `status` or `check_in_method` without explicit `::public.manager_member_attendances_*_enum` casts.
7. **DO NOT** emit unregistered `manager.attendance.qr.*` event strings into `public.outbox_events`.
8. **DO NOT** break the `[EARLY_SHIFT]|...` 409 conflict message format expected by the frontend modal.
9. **DO NOT** import sibling submodules (`attendance-daily`) or duplicate entity/migration DDL.
10. **DO NOT** exceed Rule 75 file line limits or use Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
