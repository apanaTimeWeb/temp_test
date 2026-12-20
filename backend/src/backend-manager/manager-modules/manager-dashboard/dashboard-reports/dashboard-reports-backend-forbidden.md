# Manager dashboard-reports Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, entities, or `@Module` of sibling sub-modules (`dashboard-overview` or other domains).**
2. **Never add SQL write mutations or DDL inside this pure read-only analytics module.**
3. **Never use float arithmetic (`Number(...) / 100`) on `monthly_price_minor`; always use `BigInt` via `minorToMajorRounded()`.**
4. **Never query ghost enum labels (`CHECKED_IN`, `CHECKED_OUT`, `OVERSTAY`, `ALLOTTED`, `EXPIRING` on lockers, or `OPEN` on maintenance logs).**
5. **Never use server UTC/local `new Date()` for report ranges; always use tenant business date (`public.libraries.timezone`) + `Date.UTC`.**
6. **Never expose student `name` or `smartId` inside `absenteeRows` / `absenteesChartData` when `?format=rag`.**
7. **Never omit `a.branch_id = l.branch_id` on maintenance asset joins or skip `public.branches` ownership checks.**
