# Forbidden Rules — finance-subscriptions

1. Do NOT import sibling submodules under `manager-modules/`.
2. Do NOT rewrite applied migration `1796600000023-ManagerFinanceSubscriptions-CreateTable.ts`.
3. Do NOT assume a `revision` column exists on live PG `public.manager_member_subscriptions` (`ADR-001`).
4. Do NOT emit unregistered events (e.g. `manager.finance.subscriptions.cancelled`).
5. Do NOT skip branch checks on joins (`m.branch_id = sub.branch_id`, `sh.branch_id = sub.branch_id`) or shift lookup during upgrade.
6. Do NOT cast minor-unit money columns to `::int` or use floating-point math.
7. Do NOT use server `new Date()` UTC date instead of tenant `businessDate` (`libraries.timezone`).
8. Do NOT leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, secrets) in `?format=rag`.
