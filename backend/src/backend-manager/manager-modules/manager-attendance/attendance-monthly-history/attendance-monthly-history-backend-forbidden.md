# Manager attendance-monthly-history Forbidden Operations

1. **DO NOT** map PG enum value `'EXCUSED'` to `'present'`; always map `'EXCUSED'` and legacy `'ON_LEAVE'` to `'holiday'`.
2. **DO NOT** use server-local `new Date(year, month, day)` or UTC `toISOString()` for default tenant month; use `resolveTenantBusinessMonth()` and `Date.UTC(...)`.
3. **DO NOT** bypass JWT `libraryId` or `branchId` scope; conflicting client `branchId` must throw `403`.
4. **DO NOT** join `admin_shifts`, `admin_seats`, or fetch `manager_member_attendances` without `branch_id` predicates.
5. **DO NOT** add write queries, mutations, or duplicate entity/migration DDL in this read-only module.
6. **DO NOT** import sibling submodules (`attendance-daily`, `attendance-absentee-report`).
7. **DO NOT** export unbounded CSV or skip `escapeCsvCell` formula sanitization.
8. **DO NOT** leak `libraryId`, `email`, or `phone` in `?format=rag` projections.
9. **DO NOT** use raw numeric HTTP statuses, unsafe `any`, `@ts-ignore`, or swallow DB errors into empty arrays.
10. **DO NOT** exceed Rule 75 line limits or use Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
