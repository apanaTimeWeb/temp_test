# Forbidden Rules — finance-trust-scores

1. Do NOT import sibling submodules under `manager-modules/`.
2. Do NOT rewrite applied migration `1796600000024-ManagerFinanceTrustScores-CreateTable.ts`.
3. Do NOT assume a `revision` column exists on live PG `public.manager_member_trust_scores` (`ADR-001`).
4. Do NOT skip branch checks on `m.branch_id = t.branch_id`, `sh.branch_id = t.branch_id`, or `GET /:smartId`.
5. Do NOT use server `new Date()` UTC date instead of tenant `businessDate` (`libraries.timezone`) for CSV filename.
6. Do NOT leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, secrets) in `?format=rag`.
