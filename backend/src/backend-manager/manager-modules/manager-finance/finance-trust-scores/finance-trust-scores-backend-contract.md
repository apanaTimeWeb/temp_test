# Backend Contract: finance-trust-scores

## Base Path
`/api/v1/manager/finance/trust-scores`

## Endpoints (3/3 — Read-Only)
1. `GET /api/v1/manager/finance/trust-scores`
   - Query: `branchId?` (UUID), `badge?` (`RELIABLE | MODERATE | LOW | ALL`), `shift?` (`<=80`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinanceTrustScoreDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/finance/trust-scores/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant date filename).
3. `GET /api/v1/manager/finance/trust-scores/:smartId`
   - Param: `smartId` (`1..64` chars, member code or member UUID)
   - Response: `ApiSuccess<ManagerFinanceTrustScoreDomain>` (`403` cross-branch, `404` missing).

## Live PostgreSQL Enum & Drift
- `public.manager_member_trust_scores_badge_enum`: `RELIABLE`, `MODERATE`, `LOW` (live PG has NO `revision` column; see `ADR-001`).
- Events: None (read-only module).
