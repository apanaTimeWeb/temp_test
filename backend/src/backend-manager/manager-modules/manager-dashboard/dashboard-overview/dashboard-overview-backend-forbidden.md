# Manager dashboard-overview Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, entities, or `@Module` of sibling sub-modules (`dashboard-reports` or other domains).**
2. **Never add SQL write mutations (`INSERT`/`UPDATE`/`DELETE`) or DDL inside this pure read-only aggregation module.**
3. **Never use `::double precision` float casts for monetary sums (`cashDrawer`); always use `::bigint::text` + `parseSafeMinorInt()`.**
4. **Never use `CURRENT_DATE` or server UTC/local dates; always resolve tenant business date via `public.libraries.timezone`.**
5. **Never query ghost enum values (`CHECKED_IN`, `CHECKED_OUT`, `OVERSTAY`, `ALLOCATED`, `ESCALATED`).**
6. **Never expose nested student `name`, `phone`, or `smartId` inside `?format=rag` metadata.**
7. **Never skip branch ownership checks (`public.branches`) or `s.branch_id = m.branch_id` / `sh.branch_id = m.branch_id` join predicates.**
