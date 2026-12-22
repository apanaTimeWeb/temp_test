# Manager attendance-absentee-report Forbidden Operations

1. **DO NOT** leak `parentPhone`, `parentEmail`, `email`, `phone`, or `libraryId` in `?format=rag` projections.
2. **DO NOT** update/insert `manager_member_attendances.status` without explicit `::public.manager_member_attendances_status_enum` cast.
3. **DO NOT** use `CURRENT_DATE` instead of tenant `libraries.timezone` business date (`resolveTenantBusinessDate()`).
4. **DO NOT** bypass JWT `libraryId`, `actorId`, or `branchId` scope; client `branchId` conflicting with JWT `branchId` must throw `403`.
5. **DO NOT** join `admin_shifts` or `manager_member_attendances` without `branch_id = m.branch_id` predicate.
6. **DO NOT** import sibling submodules (`attendance-daily`) or duplicate `manager_member_attendances` entity/migration DDL.
7. **DO NOT** emit unregistered `manager.attendance.absentee.parent_notified`; use registered `COMMUNICATION.NOTIFICATION.DISPATCHED`.
8. **DO NOT** export unbounded CSV or skip formula-injection neutralization (`escapeCsvCell`).
9. **DO NOT** use raw numeric HTTP statuses, unsafe `any`, `@ts-ignore`, `@ts-nocheck`, or swallow DB failures into `0` / `[]` / `success: true`.
10. **DO NOT** exceed Rule 75 file line limits or add Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
