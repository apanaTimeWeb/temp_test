# Backend Admin Rule Checklist Tracker

**Scope:** `backend/src/backend-admin/admin-modules/` (plus `admin-core/` read-only reference; `admin_navigation` served by `admin-core/admin-controllers/admin-navigation-shell.controller.ts`)
**Stack:** NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ
**Progress:** **`34/34 submodules finished.`** (Superadmin tracker `BACKEND_RULE_CHECKLIST.md` untouched.)
**Next Pending:** None — sabhi 34 admin submodules verify ho chuke hain (module-scoped; host/schema/env follow-ups noted).

## Scope Inventory (Y = 34 Unique Submodules)
| Unit | Exact Path | Status |
|---|---|---|
| 01 | `backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 02 | `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 03 | `backend/src/backend-admin/admin-modules/admin-accounting/accounting-financial-reports` | Kaam poora hua (module-scoped; host/formula follow-ups noted) |
| 04 | `backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report` | Kaam poora hua (module-scoped; host follow-ups noted) |
| 05 | `backend/src/backend-admin/admin-modules/admin-assets/assets-register` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 06 | `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 07 | `backend/src/backend-admin/admin-modules/admin-communication/communication-notices` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 08 | `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 09 | `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 10 | `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 11 | `backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-overview` | Kaam poora hua (module-scoped; host/formula follow-ups noted) |
| 12 | `backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-reports` | Kaam poora hua (module-scoped; host/formula follow-ups noted) |
| 13 | `backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 14 | `backend/src/backend-admin/admin-modules/admin-finance/finance-payments` | Kaam poora hua (module-scoped; host/policy follow-ups noted) |
| 15 | `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 16 | `backend/src/backend-admin/admin-modules/admin-finance/finance-refunds` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 17 | `backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 18 | `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 19 | `backend/src/backend-admin/admin-modules/admin-members/members-blacklist` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 20 | `backend/src/backend-admin/admin-modules/admin-members/members-coupons` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 21 | `backend/src/backend-admin/admin-modules/admin-members/members-directory` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 22 | `backend/src/backend-admin/admin-modules/admin-members/members-enquiries` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 23 | `backend/src/backend-admin/admin-modules/admin-members/members-plans` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 24 | `backend/src/backend-admin/admin-modules/admin-seats/seats-management` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 25 | `backend/src/backend-admin/admin-modules/admin-seats/seats-matrix` | Kaam poora hua (module-scoped; host/schema follow-ups noted) |
| 26 | `backend/src/backend-admin/admin-modules/admin-settings/settings-branches` | Kaam poora hua (module-scoped; host follow-ups noted) |
| 27 | `backend/src/backend-admin/admin-modules/admin-settings/settings-profile` | Kaam poora hua (module-scoped; host/legacy-sync follow-ups noted) |
| 28 | `backend/src/backend-admin/admin-modules/admin-settings/settings-security` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 29 | `backend/src/backend-admin/admin-modules/admin-settings/settings-support` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 30 | `backend/src/backend-admin/admin-modules/admin-shifts/shifts-gap` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 31 | `backend/src/backend-admin/admin-modules/admin-shifts/shifts-management` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 32 | `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance` | Kaam poora hua (module-scoped; host/env follow-ups noted) |
| 33 | `backend/src/backend-admin/admin-modules/admin-staff/staff-directory` | Kaam poora hua (module-scoped; host/legacy-sync follow-ups noted) |
| 34 | `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll` | Kaam poora hua (module-scoped; host/env follow-ups noted) |

## Unit 01 (`backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `10/10 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, zero residual rows; tested `branchBelongsToLibrary`, `createSettlement`, `listByLibraryId`, `getById`, `getByIdForUpdate`, `getKpis`, `verifySettlement` flag+approve+re-verify, `audit_logs`, `outbox_events`, cross-tenant denial)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=50`, `nonTestNonMigTsCount=19` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=8 (match=true)`, `localeMsgKeys=5 (match=true)`
- **Key fixes applied:**
  1. **P0 cross-tenant `RETURNING` subquery bug:** qualified `b.library_id = public.admin_daily_settlements.library_id` in `write.repository.ts` (previously unqualified `library_id` resolved to `b.library_id`, always true).
  2. **P0 branch ownership check:** added `branchBelongsToLibrary` before `INSERT` in `createSettlement` (`404` on mismatch).
  3. **P0 audit identity spoofing:** removed client-supplied `dto.approvedBy || 'ADMIN'` fallback; `verifySettlement` now requires trusted JWT `actorId` (`401` if absent).
  4. **P0 idempotency consistency:** bound class-level `IdempotencyInterceptor` across all 4 mutation routes (previously missing on `PATCH :id/verify`) and set `@ApiHeader({ name: 'Idempotency-Key', required: true })`.
  5. **P0 Rule 82A KPI contract parity:** added `expectedCashMinor`, `clearedCashMinor`, `pendingHandoverMinor`, `discrepancyShortageMinor`, `totalPendingCount`, `totalFlaggedCount` computed in tenant `libraries.timezone` (fallback `Asia/Kolkata`) while preserving all 8 legacy fields.
  6. **P0 concurrency, audit & outbox:** added `FOR UPDATE OF s` (`getByIdForUpdate`), `public.audit_logs` insert, and `public.outbox_events` (`ACCOUNTING.DAILY_SETTLEMENT.{CREATED,APPROVED,DISCREPANCY_FLAGGED}` v1) inside `ds.transaction`.
  7. **P1 Rule 75 & Rule 7 splits:** split `base.repository.ts` (`204L`) into `read.repository.ts` (`164L`), `write.repository.ts` (`175L`), `row.mapper.ts` (`47L`), `types.ts` (`111L`), and slim facade `repository.ts` (`109L`); split `dto.ts` (`152L`) into `create.dto.ts` (`90L`), `verify.dto.ts` (`50L`), `query.dto.ts` (`67L`).
  8. **P1 validation & query safety:** added `YYYY-MM-DD` regex, `http/https` URL validation on `bankDepositSlipUrl`, `MAX_SAFE_INTEGER` bounds, `startDate <= endDate` check, field-level `validationErrors`, `ESCAPE '\\'` LIKE escaping, deterministic `, s.id DESC` tie-breaker, `23505 -> 409` / `22P02 -> 400`, safe `500` mapping.
  9. **P1 Rule 9, 107, 117 & docs:** converted `@ApiResponse` status codes to `HttpStatus.*`; populated all 4 EN/HI Roman Hinglish locale files (`8` error + `5` message keys); added `?format=rag` on `/kpis` and `/:id` and tightened PII stripping; added `discrepancyReason` in `AdminAccountingDailySettlementMapper.toDomain`; added header comment to migration `1796600000002`; updated `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, and docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / shared / environment follow-ups (outside Unit 01 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ACCOUNTING.DAILY_SETTLEMENT.{CREATED,APPROVED,DISCREPANCY_FLAGGED}` (v1).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts`: currently uses in-memory `Map` instead of durable PostgreSQL `idempotency_keys` (Rule 103).
  - `admin-core/admin-services/admin-i18n.service.ts` & global exception filter: wire runtime forwarding of `validationErrors` and `messageKey`.
  - Live DB vs migration `1796500000001`: live `status`/`resolution_action` are PostgreSQL enum types and PK is `PK_8c3d678b9bb275060a9df22ec40`, whereas initial migration uses `varchar(32)` and `PK_adm_daily_settlements` (historical applied migration untouched per Rule 24).
  - CI tooling (`eslint`, SAST, SCA, `gitleaks`, `bullmq` outbox relay worker) not installed in `backend/package.json`.
  - Note: Frontend `admin_accounting/accounts_daily_settlement` uses `accounts_` prefix vs backend `accounting-` (dual controller aliases preserve 100% route parity).

## Unit 02 (`backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `EXISTING_EXPENSE_ROWS_AFTER_ROLLBACK=6`, zero residual rows; tested `findActiveCategoryById` without `is_active`, `listCategories`, `branchBelongsToLibrary`, `createExpense`, `listExpenses` with `ESCAPE '\\'`, `getExpenseByIdForUpdate`, `approveOrReject` + re-approve `null`, `softDeleteExpense` + re-delete `null`, `audit_logs`, `outbox_events`, cross-tenant denial)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=50`, `nonTestNonMigTsCount=20` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrMatch=true`, `localeMsgMatch=true`
- **Key fixes applied:**
  1. **P0 live PG `42703` crash fix:** removed nonexistent `AND is_active = true` predicate from `findActiveCategoryById` (`public.admin_expense_categories` has no `is_active` column in live PG).
  2. **P0 cross-tenant `RETURNING` subquery bug:** qualified `b.library_id = public.admin_expenses.library_id` in `write.repository.ts`.
  3. **P0 audit identity spoofing:** removed client-supplied `dto.approvedBy || 'ADMIN'` fallback; `approveOrReject` now requires trusted JWT `actorId` (`401`).
  4. **P0 concurrency, audit & outbox:** wrapped `createExpense`, `approveOrReject`, `deleteExpense` in `ds.transaction` with `FOR UPDATE OF e` on approval, `public.audit_logs` inserts, and `public.outbox_events` (`ACCOUNTING.EXPENSE.{CREATED,APPROVED,REJECTED,DELETED}` v1); upgraded `voucherNo` to collision-resistant `EXP-${YYYYMMDD}-${randomBytes(3).hex}`.
  5. **P1 Rule 75 & Rule 7 splits:** split `repository.ts` (`290L`) into `read.repository.ts` (`141L`), `write.repository.ts` (`145L`), `row.mapper.ts` (`51L`), `types.ts` (`93L`), and facade `repository.ts` (`98L`); split `dto.ts` (`148L`) into `create.dto.ts` (`91L`), `approval.dto.ts` (`27L`), `query.dto.ts` (`66L`); replaced identity passthrough `mapper.ts` with typed `toDomain()`.
  6. **P1 validation, query safety, Swagger, locales & docs:** strict `YYYY-MM-DD`, `http/https` `receiptUrl`, `MAX_SAFE_INTEGER`, `startDate <= endDate`, field-level `validationErrors`, `ESCAPE '\\'` LIKE escaping, `, e.id DESC` & `, id ASC` tie-breakers, `23505 -> 409` / `22P02 -> 400`, safe `500`, `@ApiResponse(HttpStatus.*)` on all 6 routes, accurate `Idempotency-Key`/`x-library-id` Swagger, `?format=rag` on all 3 GET endpoints, populated EN/HI Roman Hinglish locales (`9` error + `6` message keys), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, and docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / shared / environment follow-ups (outside Unit 02 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ACCOUNTING.EXPENSE.{CREATED,APPROVED,REJECTED,DELETED}` (v1).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts`: upgrade RAM `Map` to durable PostgreSQL `idempotency_keys`.
  - Global exception filter forwarding `validationErrors`/`messageKey`; BullMQ/Redis outbox relay worker; CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Historical schema drift: live `admin_expense_categories` omits `is_active`/`color`, live `mode`/`status` use PG enums, PKs use auto-hashes (applied migration `1796500000002` untouched per Rule 24).

## Unit 03 (`backend/src/backend-admin/admin-modules/admin-accounting/accounting-financial-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN READ ONLY ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `full: { inc: "450000", exp: "580000", ref: "0", net: "-130000", months: 1, cats: 2 }`, `ranged` matches, `otherZero: true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=40`, `nonTestNonMigTsCount=11` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrMatch=true`, `localeMsgMatch=true`
- **Key fixes applied:**
  1. **P0 timezone-accurate refund boundary (`Rule 71 / 124`):** replaced naive `created_at::date` with `COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date)` using `libraries.timezone` fallback `Asia/Kolkata`.
  2. **P0 live PG `08P01` fix caught during live test:** split `summaryParams` (includes `tzParam`) from `sharedParams` so PostgreSQL extended query protocol never receives unused bind parameters; inlined `WITH tenant_tz AS (...)` so `sql-schema-parity-audit.test.mjs` passes `3/3`.
  3. **P1 performance, mapper & types:** parallelized `summary`/`monthly`/`categories` via `Promise.all`; added fallback currency lookup (`admin_payments` -> `admin_expenses` -> `'INR'`); added `, category ASC` tie-breaker; extracted `financial-reports-types/admin-accounting-financial-reports.types.ts`; replaced identity passthrough `mapper.ts` with typed BigInt `toDomain()`.
  4. **P1 validation, Swagger, Rule 50, locales & docs:** strict `YYYY-MM-DD` regex + real calendar-date check (`2026-02-31` rejected), `InvalidDateRangeException`, `22P02 -> 400`, safe `500`, `@ApiResponse(HttpStatus.*)`, `x-library-id` `required: false`, normalized `ACCOUNTING.FINANCIAL_REPORT.GENERATED` constant, populated EN/HI Roman Hinglish locales (`4` error + `1` message keys), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`4/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`5/5 PASS`).
- **Product / host / environment follow-ups (outside Unit 03 writable scope):**
  - **ADR-001 (Financial formula decision):** `admin_expenses` currently includes `PENDING_APPROVAL` (`status <> 'REJECTED'`; live DB has `3` `PENDING_APPROVAL` vs `1` `APPROVED`), and `monthly[].netMinor` is `income - expense` (overall `netProfitMinor = income - expense - refunds`). Preserved pending owner decision.
  - `admin-accounting-dependencies.md` (domain root, outside Unit 03) still references old lowercase event string `'admin.accounting.financial_report.generated'`.
  - Global exception filter `messageKey` forwarding & CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 04 (`backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN READ ONLY ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `total: 3, vacant: 1, maint: 2, loss: "0", currency: "INR"`, `wildcardPercentMatches: 0`, `otherZero: true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=40`, `nonTestNonMigTsCount=11` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrMatch=true`, `localeMsgMatch=true`
- **Key fixes applied:**
  1. **P0 tenant timezone (`Rule 71 / 124`):** replaced host `CURRENT_DATE` / `s.updated_at::date` with inline `WITH tenant_tz AS (...)` using `libraries.timezone` fallback `Asia/Kolkata`.
  2. **P0 LIKE wildcard safety (`Rule 92`):** escaped `%`, `_`, `\` in BOTH `search` AND `shiftName` with `ESCAPE '\\'`; verified literal `%` returns `0` matches on live PG.
  3. **P1 query optimization & determinism:** extracted scalar `currency_ref` CTE (`admin_shifts` -> `admin_payments` -> `'INR'`), reused single `endDate` bind param, added `, s.id ASC` tie-breaker.
  4. **P1 validation, mapper, types, Swagger, Rule 50, locales & docs:** strict `YYYY-MM-DD` regex + real calendar-date check (`2026-02-31` rejected), `InvalidDateRangeException`, `22P02 -> 400`, safe `500`, extracted `types.ts`, replaced identity passthrough `mapper.ts` with typed BigInt `toDomain()`, `@ApiResponse(HttpStatus.*)`, `x-library-id` `required: false`, normalized `ACCOUNTING.SEAT_GAP_REPORT.GENERATED` constant, EN/HI Roman Hinglish locales (`4` error + `1` message keys), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`4/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`5/5 PASS`).
- **Host / contract follow-ups (outside Unit 04 writable scope):**
  - `admin-accounting-dependencies.md` (domain root) still references old lowercase event string `'admin.accounting.seat_gap_report.generated'`.
  - Global exception filter `messageKey` forwarding & CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 05 (`backend/src/backend-admin/admin-modules/admin-assets/assets-register`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `RESIDUAL_CHECK: {"before":{"assets":2,"audits":137,"outbox":156},"after":{"assets":2,"audits":137,"outbox":156},"match":true}`; verified `branchBelongsToLibrary`, `getTenantToday`, `createAsset` with `NOT_APPLICABLE -> NONE -> NOT_APPLICABLE`, `listAssets` with `ESCAPE '\\'`, `getKpis` with `warrantyExpiringSoonCount`, `getByIdForUpdate`, `updateAsset`, `updateAmc`, `insertAuditLog` (with `id` & `occurred_at` + real user FK), `insertOutboxEvent` (with `id`, `event_id`, `available_at`, `attempt_count`), `softDeleteAsset` + re-delete `null`, and cross-tenant denial)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=49`, `nonTestNonMigTsCount=19` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=7 (match=true)`, `localeMsgKeys=7 (match=true)`
- **Key fixes applied:**
  1. **P0 live PG enum crash (`22P02` -> 500) on `NOT_APPLICABLE`:** live `admin_assets_amc_status_enum` only has `('ACTIVE','ACTIVE_AMC','UNDER_WARRANTY','EXPIRED','EXPIRED_NO_AMC','NONE')`. Added `toDbAmcStatus`/`fromDbAmcStatus` mapping (`'NOT_APPLICABLE' <-> 'NONE'`, `'ACTIVE' -> 'ACTIVE_AMC'`, `'EXPIRED' -> 'EXPIRED_NO_AMC'`) across create/updateAmc/list filter/row mapper.
  2. **P0 cross-tenant `RETURNING` subquery bug:** qualified `b.id = public.admin_assets.branch_id AND b.library_id = public.admin_assets.library_id` in all 3 write SQL queries (`INSERT`, `UPDATE`, `UPDATE AMC`).
  3. **P0 transactions, locking, trusted actor, audit & outbox:** wrapped all 4 mutations in `ds.transaction`, added `FOR UPDATE OF a` (`getByIdForUpdate`), required verified JWT `tenantContext.actorId` (`401` if absent), fixed `tenantContext.roles?.[0]` (`TS2551` caught by strict `tsc`), inserted `public.audit_logs` (explicit `id` + `occurred_at` caught by live PG `23502`!) and `public.outbox_events` (explicit `id`, `event_id`, `available_at`, `attempt_count`, Rule 50 `ASSETS.REGISTER.{CREATED,UPDATED,AMC_UPDATED,DELETED}` v1).
  4. **P0 DTO validation & DB column parity:** aligned `@MaxLength` to live PG (`assetCode: 40`, `name/locationWithinBranch/vendorName/amcVendorName: 120`), removed barrel re-exports, added real calendar-date check (`2026-02-31` rejected), non-negative PG `BIGINT` bounds, `lastServiceDate <= nextScheduledServiceDate`, empty update patch rejection, strict `@IsIn` query enums, `AdminAssetsRegisterKpiQueryDto`, field-level `validationErrors`, and fixed `"gym"` -> `"library"` error messages.
  5. **P1 KPIs, timezone, RAG PII, Rule 75 & Rule 7 split:** added `warrantyExpiringSoonCount` (tenant-tz 30-day window matching frontend `isExpiringSoon`) while preserving all 10 legacy KPI fields; tenant-tz default `purchaseDate`; `ESCAPE '\\'` LIKE escaping + `, a.id DESC` tie-breaker; `?format=rag` on all 3 GET routes with PII redaction of `vendorContact`, `amcVendorContact`, `serialNumber`; split `base.repository.ts` (`228L` with hack exception) & `service.ts` (`406L`) into `read.repository.ts`, `write.repository.ts`, `repository.ts` facade, `types.ts`, `validation.domain.ts`, `command.service.ts`, and slim `service.ts`; removed superseded `base.repository.ts` & `base-sql.constants.ts`.
  6. **P1 Swagger, locales, contracts & docs:** `@ApiResponse(HttpStatus.*)` on all 7 routes, accurate `Idempotency-Key` (`required: true` on `POST`/`PATCH`, optional note on naturally idempotent `DELETE`), `x-library-id` `required: false`, populated EN/HI Roman Hinglish locales (`7` err / `7` msg keys), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, and docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / migration / environment follow-ups (outside Unit 05 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ASSETS.REGISTER.{CREATED,UPDATED,AMC_UPDATED,DELETED}` (v1).
  - Forward migration: `ALTER TYPE admin_assets_amc_status_enum ADD VALUE IF NOT EXISTS 'NOT_APPLICABLE'` and replace non-partial `UQ_adm_assets_gym_code` with partial unique index `WHERE deleted_at IS NULL` (historical applied migration `1796500000003` untouched per Rule 24).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts`: upgrade RAM `Map` to durable PostgreSQL `idempotency_keys` (Rule 103).
  - Global exception filter `validationErrors`/`messageKey` forwarding, BullMQ/Redis outbox relay worker, `admin-assets-dependencies.md` event string sync (domain root), and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 06 (`backend/src/backend-admin/admin-modules/admin-communication/communication-complaints`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped; includes IST/local-midnight `resolved_date` regression)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `LIVE_PG_SUMMARY: {"branchName":"Main Campus","resolvedDate":"2026-12-20","resolvedByMatches":true,"reopenCleared":true,"anonMasked":true,"crossLibZero":true}`, `RESIDUAL_CHECK: {"before":{"complaints":2,"audits":137,"outbox":156},"after":{"complaints":2,"audits":137,"outbox":156},"match":true}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=46`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 cross-tenant `RETURNING` subquery bug:** qualified `b.id = public.admin_complaints.branch_id AND b.library_id = public.admin_complaints.library_id` in both `INSERT` and `UPDATE`.
  2. **P0 audit identity spoofing:** required verified JWT `tenantContext.actorId` (`401`) on both `POST` and `PATCH :id/status`; kept optional `dto.resolvedBy` in DTO whitelist for frontend compatibility while strictly ignoring it and recording `resolved_by = trustedActor.actorId` on `RESOLVED` (cleared on reopen).
  3. **P0 anonymous privacy & RAG PII redaction:** guarded search SQL with `NOT c.anonymous` around `student_name`/`student_phone`; masked `memberId`/`studentName`/`studentPhone` on write/read/audit; added `studentName`, `studentPhone`, `memberId`, `resolvedBy` (camel & snake) to RAG `PII_KEYS`.
  4. **P0 IST->UTC `resolved_date` day-shift bug caught live:** live PG test returned `"2026-12-19"` instead of `"2026-12-20"` because `pg` parses `DATE` as local-midnight `Date` and `formatDateOnly` used `getUTCDate()`. Fixed to local `getFullYear()/getMonth()/getDate()`, added regression unit test, and re-verified `"2026-12-20"` live.
  5. **P0 transactions, locking, audit & outbox:** wrapped both mutations in `ds.transaction`, added `FOR UPDATE OF c` (`getByIdForUpdate`), `public.audit_logs` (explicit `id`/`occurred_at`), `public.outbox_events` (Rule 50 `COMMUNICATION.COMPLAINT.{SUBMITTED,STATUS_UPDATED}` v1, explicit `id`/`event_id`/`available_at`/`attempt_count`), tenant-tz `resolved_date`, and explicit PG enum casts.
  6. **P1 Rule 7 split, validation, Swagger, locales & docs:** concern-split `read.repository.ts`, `write.repository.ts`, `repository.ts` facade, and `types.ts`; `ESCAPE '\\'` + `, c.id DESC`; `"gym"` -> `"library"` (`404`); `validationErrors`/`messageKey` + `401` + `22P02/22001/22003/23503 -> 400` / `23505 -> 409` / safe `500`; `Idempotency-Key` `required: true` on `POST`/`PATCH`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`; EN/HI Roman Hinglish locales (`6` err / `3` msg keys); `contracts/` (`7/7`), `AI_REPAIR_SCOPE.md`, and docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / cross-unit follow-ups (outside Unit 06 writable scope):**
  - `src/core/event-registry.constants.ts`: register `COMMUNICATION.COMPLAINT.{SUBMITTED,STATUS_UPDATED}` (v1) + sync domain-root `admin-communication-dependencies.md`.
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts`: upgrade RAM `Map` to durable PostgreSQL `idempotency_keys` (Rule 103); global filter `validationErrors`/`messageKey` forwarding; BullMQ relay worker; CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Optional forward migration: make `IDX_adm_comp_gym_status` partial (`WHERE deleted_at IS NULL`); applied migrations `1796500000004` & `1796600000003` untouched (Rule 24).
  - Final-sweep note (do NOT touch during Unit 06): check `formatPgDate` in Unit 05 (`assets-register`) for the same `getUTCDate()` vs local-midnight `pg` `DATE` pattern.

## Unit 07 (`backend/src/backend-admin/admin-modules/admin-communication/communication-notices`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `LIVE_PG_SUMMARY: {"validTill":"2026-12-31","branchName":"Main Campus","activeWildcard":1,"crossLibZero":true,"updatedTitle":"Unit07 Updated","recipients":4,"auditAndOutboxInserted":true,"reDeleteNull":true}`, `RESIDUAL_CHECK: {"before":{"notices":3,"audits":137,"outbox":156},"after":{"notices":3,"audits":137,"outbox":156},"match":true}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=45`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=5 (match=true)`
- **Key fixes applied:**
  1. **P0 `pg` `DATE` corruption fix (`String(row.valid_till).slice(0, 10)` -> `"Thu Dec 31"`):** added `formatNoticeDateOnly` using local `getFullYear()/getMonth()/getDate()`, verified live returning `"2026-12-31"`.
  2. **P0 tenant-tz `activeOnly`:** replaced host `CURRENT_DATE` with `libraries.timezone` fallback `'Asia/Kolkata'`.
  3. **P0 trusted actor, `FOR UPDATE OF n`, `audit_logs` & `outbox_events`:** required verified JWT `actorId` (`401`) across all 4 mutations (`create`, `update`, `broadcast`, `delete`); wrapped all 4 (including `deleteNotice`) in `ds.transaction` with `FOR UPDATE OF n`, `public.audit_logs`, and Rule 50 `public.outbox_events` (`COMMUNICATION.NOTICE.{CREATED,UPDATED,BROADCASTED,DELETED}` v1) so `broadcastNotice` enqueues async delivery outside the DB transaction.
  4. **P0 validation & channel allowlist:** strict `YYYY-MM-DD` regex + `isValidCalendarDate` (`2026-02-31` rejected), channel allowlist (`WHATSAPP|EMAIL|SMS|PUSH|IN_APP`), array bounds (`ArrayMaxSize(10)`, `MaxLength(24)`), empty update patch rejection, `branchBelongsToLibrary` (`404`) on both `create` & `update`.
  5. **P1 Rule 75 & Rule 7 concern-split:** split `repository.ts` (`225L` > `200L`) into `read.repository.ts`, `write.repository.ts`, `repository.ts` facade, and `types.ts`; added explicit PG enum casts (`admin_notices_priority_enum`, `admin_members_status_enum`), `ESCAPE '\\'`, `, n.id DESC` tie-breaker.
  6. **P1 Swagger, errors, locales, contracts & docs:** `PATCH :id` `Idempotency-Key` `required: true`, `DELETE :id` naturally idempotent (interceptor removed), `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`, `401`/`409`/`validationErrors`/`messageKey`/safe `500`, EN/HI Roman Hinglish locales (`6` err / `5` msg keys), `contracts/` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / environment follow-ups (outside Unit 07 writable scope):**
  - `src/core/event-registry.constants.ts`: register `COMMUNICATION.NOTICE.{CREATED,UPDATED,BROADCASTED,DELETED}` (v1) + sync domain-root `admin-communication-dependencies.md`.
  - BullMQ/Redis outbox relay consumer for `COMMUNICATION.NOTICE.BROADCASTED` external channel dispatch.
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, optional partial index migration (`IDX_adm_notices_gym_valid`, `IDX_adm_notices_sa_id`), and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 08 (`backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `LIVE_PG_SUMMARY: {"branchName":"Main Campus","wildcardHighUnread":1,"crossLibZero":true,"markedRead":true,"markAllUpdatedCount":0,"auditAndOutboxInserted":true,"reDismissNull":true}`, `RESIDUAL_CHECK: {"before":{"notifs":4,"audits":137,"outbox":156},"after":{"notifs":4,"audits":137,"outbox":156},"match":true}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=45`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=5 (match=true)`
- **Key fixes applied:**
  1. **P0 XSS / open-redirect defense on `actionLink`:** added `isSafeActionLink` allowlisting single-slash relative paths and `http/https` URLs; rejects `javascript:`, `data:`, `vbscript:`, and `//` protocol-relative URLs.
  2. **P0 trusted actor, transactions, `FOR UPDATE OF n`, `audit_logs` & `outbox_events`:** required verified JWT `actorId` (`401`) on all 4 mutations (`create`, `markRead`, `markAllRead`, `dismiss`); wrapped all 4 in `ds.transaction` with `FOR UPDATE OF n` on single-row read/dismiss, `public.audit_logs`, and Rule 50 `public.outbox_events` (`COMMUNICATION.NOTIFICATION.{CREATED,READ,ALL_READ,DISMISSED}` v1).
  3. **P1 DTO validation & Swagger:** strict `@IsIn(['true','false'])` on `unreadOnly`/`highOnly`, `@IsIn(['json','rag'])` on `format`, `AdminNotificationMarkAllReadQueryDto` (`branchId?: UUID`), `Idempotency-Key` `required: true` on `POST`/`PATCH`, `DELETE :id` naturally idempotent (interceptor removed), `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 5 routes.
  4. **P1 Rule 7 split, query safety, errors, locales & docs:** concern-split `read.repository.ts`, `write.repository.ts`, `repository.ts` facade, `types.ts`; explicit `::public.admin_notifications_priority_enum` casts, `ESCAPE '\\'`, `, n.id DESC` tie-breaker; `401`/`409`/`validationErrors`/`messageKey`/safe `500`; EN/HI Roman Hinglish locales (`6` err / `5` msg keys); `contracts/` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / environment follow-ups (outside Unit 08 writable scope):**
  - `src/core/event-registry.constants.ts`: register `COMMUNICATION.NOTIFICATION.{CREATED,READ,ALL_READ,DISMISSED}` (v1) + sync domain-root `admin-communication-dependencies.md`.
  - Forward migration to drop duplicate lowercase index `idx_adm_notif_gym_read` (same columns as `"IDX_adm_notif_gym_read"`); applied migration `1796500000006` untouched (Rule 24).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 09 (`backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `3/3 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `LIVE_PG_SUMMARY: {"branchName":"Main Campus","wildcardDateMatch":1,"crossLibZero":true,"updatedStatus":"SENT","errorCleared":true,"providerId":"wamid.test123","auditAndOutboxInserted":true}`, `RESIDUAL_CHECK: {"before":{"logs":0,"audits":137,"outbox":156},"after":{"logs":0,"audits":137,"outbox":156},"match":true}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=45`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 RAG PII & message redaction (`Rule 117`):** added `recipientPhone`, `studentName`, `memberId`, `messageContent` (camel & snake) to `PII_KEYS`; masked phone numbers (`***3210`) via `maskPhoneForAudit` in `audit_logs` and `outbox_events`.
  2. **P0 tenant-tz date range filters (`Rule 71 / 124`):** replaced `l.created_at::date` with inline `WITH tenant_tz AS (...)` `(l.created_at AT TIME ZONE tenant_tz.tz)::date` using `libraries.timezone` fallback `'Asia/Kolkata'`; added real calendar-date check (`2026-02-31` rejected) and `dateFrom <= dateTo` check.
  3. **P0 trusted actor, `FOR UPDATE OF l`, `audit_logs` & `outbox_events`:** required verified JWT `actorId` (`401`) on both mutations (`create`, `updateStatus`); wrapped `updateStatus` in `ds.transaction` with `FOR UPDATE OF l`, `public.audit_logs`, and Rule 50 `public.outbox_events` (`COMMUNICATION.WHATSAPP_LOG.{DISPATCHED,STATUS_UPDATED}` v1).
  4. **P1 Rule 7 split, SQL enum casts, escaping & Swagger:** concern-split `read.repository.ts`, `write.repository.ts`, `repository.ts` facade, `types.ts`; explicit `::public.admin_whatsapp_logs_status_enum` casts (`$3::text = 'FAILED'` fix in `CASE`), `ESCAPE '\\'`, `, l.id DESC` tie-breaker; strict `@IsIn(['json','rag'])` `format`, `Idempotency-Key` `required: true` on `POST`/`PATCH`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`; `401`/`409`/`validationErrors`/`messageKey`/safe `500`; EN/HI Roman Hinglish locales (`6` err / `3` msg keys); `contracts/` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`).
- **Host / environment follow-ups (outside Unit 09 writable scope):**
  - `src/core/event-registry.constants.ts`: register `COMMUNICATION.WHATSAPP_LOG.{DISPATCHED,STATUS_UPDATED}` (v1) + sync domain-root `admin-communication-dependencies.md`.
  - Forward migration to drop duplicate lowercase index `idx_adm_wa_log_gym_status` (same columns as `"IDX_adm_wa_log_gym_status"`); applied migration `1796500000007` untouched (Rule 24).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 10 (`backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `{"wildcardMatched":1,"wildcardMiss":0,"crossTenant":0,"updatedMode":"MANUAL_FREE_WEB","reDelete404":true,"dupSoftDeleted409":true,"auditCount":3,"outboxCount":3}`, `RESIDUAL_CHECK: {"match":true,"before":{"templates":2,"audits":137,"outbox":156},"after":{"templates":2,"audits":137,"outbox":156}}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=45`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=4 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), atomic transactions & `FOR UPDATE`:** added `@AdminTenantScope()` on `command.controller.ts` passing `{ actorId, actorRole: roles?.[0] }`; enforced UUID `actorId` (`401`) on `POST`, `PATCH :id`, `DELETE :id`; wrapped all 3 mutations in `ds.transaction` with `FOR UPDATE` locking on update/delete, `public.audit_logs` (explicit `id`/`occurred_at`), and Rule 50 `public.outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.{CREATED,UPDATED,DELETED}` v1).
  2. **P0 live PG enum cast & non-partial unique conflict (`409`):** added explicit `::public.admin_whatsapp_templates_dispatch_mode_enum` casts on `WHERE`, `INSERT`, and `UPDATE`; updated duplicate pre-check to cover soft-deleted rows reserved by non-partial `UQ_adm_wa_tpl_gym_key` and mapped PG `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500`.
  3. **P0 SQL wildcard safety & deterministic paging:** added `escapeWhatsappTemplateLikePattern` + `ESCAPE '\\'` on `ILIKE` search and `, id ASC` tie-breaker preserving `created_at ASC` order.
  4. **P1 Rule 7/75 split, validation, Swagger, RAG, locales & docs:** split `repository.ts` into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `whatsapp-templates-types/`; compacted `service.ts` under 300 lines; strict `@IsIn(['json','rag'])` `format`, `@IsNotEmpty()` on create required fields, blank `title`/`body` checks and empty `{}` patch rejection (`400`) on update; `Idempotency-Key` `required: true` on `POST`/`PATCH`, removed `IdempotencyInterceptor` from naturally idempotent `DELETE`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes; expanded RAG `PII_KEYS` + `title` fallback; populated EN/HI Roman Hinglish locales (`6` err / `4` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`7/7 PASS`).
- **Host / schema / frontend follow-ups (outside Unit 10 writable scope):**
  - `src/core/event-registry.constants.ts`: register `COMMUNICATION.WHATSAPP_TEMPLATE.{CREATED,UPDATED,DELETED}` (v1) + sync domain-root `admin-communication-dependencies.md`.
  - Live DB vs applied migration `1796500000008` (untouched per Rule 24): `dispatch_mode` is PostgreSQL enum `public.admin_whatsapp_templates_dispatch_mode_enum` (migration declares `varchar(32)`), and `UQ_adm_wa_tpl_gym_key` is non-partial `UNIQUE (library_id, template_key)`.
  - Frontend read-only parity note: `EditModal.tsx` caps `category` at `100` chars vs DB `varchar(64)` (backend enforces `@MaxLength(64)`), and `body` at `1024` chars vs backend DTO `4000` (DB is `text`).
  - `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 11 (`backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN READ ONLY ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `mainLibMonth: {members:4,active:4,seats:6,occupied:3,revenue:"450000",expense:"580000",dues:"0",complaints:2,enquiries:4,unread:0,currency:"INR"}`, `windowsOk: {today:"0",week:"220000",last3m:"450000",year:"450000",custom2026:"450000"}`, `nullTzFallbackOk:"INR"`, `emptyTenantZero:true`, `branchSummaryCount:2`, `branchSummarySingleCount:1`, `singleBranchSeats:6`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=42`, `nonTestNonMigTsCount=13` (Rule 0I target `5-20`), `rule75=[]` (per-layer limits checked), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=3 (match=true)`, `localeMsgKeys=2 (match=true)`
- **Key fixes applied:**
  1. **P0 tenant timezone accuracy (`Rule 71 / 124`):** replaced all host `CURRENT_DATE` / `date_trunc('month', col)` references with inline `TENANT_TODAY_CTE` using `public.libraries.timezone` fallback `'Asia/Kolkata'`, index-friendly range predicates, pure `date + 7` for `expiring_members`, and reused custom date bind params (`$startIdx`/`$endIdx`).
  2. **P0 strict validation & safe error mapping:** added `isValidIsoCalendarDate` (`2026-02-31` rejected), strict `@Matches(/^\d{4}-\d{2}-\d{2}$/)` on `startDate`/`endDate`, strict `@IsIn(['json','rag'])` `format`, strict `range` allowlist rejection (`400`), `startDate <= endDate` check with field-level `validationErrors`/`messageKey`, and PG `22P02/22007/22008 -> 400` / unknown -> safe `500`.
  3. **P0 Rule 7/75 repository split & real typed mappers:** split `repository.ts` (`244L > 200L`) into `sql.helpers.ts`, `read.repository.ts`, thin facade `repository.ts`, and `overview-types/`; replaced identity passthrough `mapper.ts` with `mapOverviewSqlRowToDomain` and `mapBranchSummarySqlRowToDomain` (`int8` minor-unit strings + finite integer counts).
  4. **P1 branch-summary currency, determinism, RAG, Swagger, Rule 50, locales & docs:** scoped `branchSummary` currency fallback (`branchId` -> `admin_payments` -> `admin_expenses` -> `'INR'`), added `, b.id ASC` tie-breaker, added `?format=rag` on `GET /branch-summary` and redacted `managerName` in `PII_KEYS`; set `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on both routes, normalized `DASHBOARD.OVERVIEW.VIEWED` (Rule 50), populated EN/HI Roman Hinglish locales (`3` err / `2` msg keys, zero Devanagari), updated `contracts/required-core-contracts.json` (`4/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md` now documenting both routes, `forbidden.md`), and expanded unit tests (`7/7 PASS`).
- **Product / host / environment follow-ups (outside Unit 11 writable scope):**
  - **ADR-001 (shared with Unit 03):** `admin_expenses` currently sums `status::text <> 'REJECTED'` (includes `PENDING_APPROVAL`). Preserved pending owner decision.
  - `public.admin_payments_status_enum` has `{PAID,COMPLETED,PENDING,REVERSED,REFUNDED,VOIDED}` (no `OVERDUE`/`SUCCESS`/`VERIFIED`/`SETTLED` labels; SQL casts `::text` safely).
  - `src/core/event-registry.constants.ts`: register `DASHBOARD.OVERVIEW.VIEWED` (v1) + global filter `validationErrors`/`messageKey` forwarding + CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 12 (`backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL read-only test (`Pool`):** `PASS` (`PG_EXIT=0`, `thisMonth: {currency:"INR",rev:"450000",exp:"580000",net:"-130000",shifts:3,branches:2,months:[{month:"2026-12",revenueMinor:"450000",expenseMinor:"580000",newMembers:4,exitedMembers:0}]}`, `last3MonthsRev:"450000"`, `thisYearRev:"450000"`, `nullTzCurrency:"INR"`, `singleBranchCount:1`, `emptyTenantZero:true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=42`, `nonTestNonMigTsCount=13` (Rule 0I target `5-20`), `rule75=[]` (per-layer limits checked), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=3 (match=true)`, `localeMsgKeys=1 (match=true)`
- **Key fixes applied:**
  1. **P0 tenant timezone accuracy (`Rule 71 / 124`):** replaced host `CURRENT_DATE` and session-tz `date_trunc` calls with `buildReportsBoundsCte` using `public.libraries.timezone` fallback `'Asia/Kolkata'` and `AT TIME ZONE bounds.tz` on `monthlySeries` `mem`/`exited`.
  2. **P0 Rule 7/75 repository split & `Promise.all` parallelization:** split `repository.ts` (`215L > 200L`) into `sql.helpers.ts`, `read.repository.ts`, thin facade `repository.ts`, and `reports-types/`; executed all 4 independent queries in parallel via `Promise.all`; replaced identity passthrough `mapper.ts` with typed BigInt mappers (`mapReportTotalsRow`, `mapShiftOccupancyRow`, `mapBranchSummaryReportRow`, `mapMonthlySeriesRow`).
  3. **P1 determinism, validation, Swagger, RAG, Rule 50, locales & docs:** added `, sh.id ASC` and `, b.id ASC` tie-breakers; strict `@IsIn(['json','rag'])` `format`, `validationErrors`/`messageKey` on exceptions, PG `22P02/22007/22008 -> 400` / safe `500`; `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`; expanded RAG `PII_KEYS` + range title fallback; normalized `DASHBOARD.REPORTS.GENERATED` (Rule 50); populated EN/HI Roman Hinglish locales (`3` err / `1` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`4/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`5/5 PASS`).
- **Product / host / environment follow-ups (outside Unit 12 writable scope):**
  - **ADR-001 (shared with Units 03 & 11):** `admin_expenses` currently sums `status::text <> 'REJECTED'` (includes `PENDING_APPROVAL`). Preserved pending owner decision.
  - `public.admin_payments_status_enum` has `{PAID,COMPLETED,PENDING,REVERSED,REFUNDED,VOIDED}` (no `SUCCESS`/`VERIFIED`/`SETTLED` labels; SQL casts `::text` safely).
  - `src/core/event-registry.constants.ts`: register `DASHBOARD.REPORTS.GENERATED` (v1) + global filter `validationErrors`/`messageKey` forwarding + CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 13 (`backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `8/8 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `suspendedCountRun1:1`, `maintenanceSeatPreserved:true`, `occupiedSeatReleased:true`, `listedSuspended:1`, `restoredStatus:"ACTIVE"`, `blocked409:true`, `auditCount:4`, `outboxCount:4`, `RESIDUAL_CHECK match:true` `{rules:1,members:4,seats:9,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=45`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]` (per-layer limits checked), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=5 (match=true)`
- **Key fixes applied:**
  1. **P0 restore state-transition security bug (`BLOCKED`/`EXPIRED -> 409`):** `restoreSuspendedMember` previously had NO `status = 'SUSPENDED'` guard (allowing blacklisted `BLOCKED` members to be restored to `ACTIVE`). Added `FOR UPDATE` lock + `status !== 'SUSPENDED'` check returning `409 CONFLICT` + guarded `WHERE status::text = 'SUSPENDED'`.
  2. **P0 seat release safety guard:** `executeAutoSuspend` previously risked flipping `MAINTENANCE`/`BROKEN` seats to `FREE`; added `AND s.status::text IN ('OCCUPIED', 'EXPIRING')`, explicit `::public.admin_seats_status_enum` / `::public.admin_members_status_enum` casts, and deadlock-safe `ORDER BY m.id ASC FOR UPDATE OF m`.
  3. **P0 verified JWT actor (`401`), tenant-tz, `audit_logs` & Rule 50 `outbox_events`:** enforced `actorId` UUID (`401`) on `PUT /rules`, `POST /execute/:branchId`, and `PATCH /members/:memberId/restore`; added branch ownership check on `executeRun`; replaced host `CURRENT_DATE` with inline `tenant_tz` CTE (`libraries.timezone` fallback `'Asia/Kolkata'`); wrote atomic `public.audit_logs` (explicit `id`/`occurred_at`) and Rule 50 `public.outbox_events` (`FINANCE.AUTO_SUSPEND.{RULE_UPDATED,EXECUTED,MEMBER_RESTORED}` v1).
  4. **P0/P1 Rule 7/75 split, mappers, RAG, Swagger, locales & docs:** split `repository.ts` (`283L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `auto-suspend-types/`; replaced identity passthrough `mapper.ts` with typed mappers; added `?format=rag` on `GET /members` and expanded `PII_KEYS` (`phone`, `memberCode`); set `Idempotency-Key` `required: true` on all 3 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 5 routes; mapped PG `23505 -> 409` / `22P02/22001/22003/23503 -> 400` / safe `500`; populated EN/HI Roman Hinglish locales (`6` err / `5` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`8/8 PASS`).
- **Host / schema / product follow-ups (outside Unit 13 writable scope):**
  - Duplicate live unique indexes on `public.admin_auto_suspend_rules`: `"UQ_adm_auto_susp_gym_branch"` (non-partial) and `uq_adm_auto_susp_gym_branch` (partial `WHERE deleted_at IS NULL`); applied migration `1796500000009` untouched per Rule 24.
  - `sendWhatsappWarning` DTO/UI flag has no column in `public.admin_auto_suspend_rules` (not persisted yet; owner schema decision).
  - `src/core/event-registry.constants.ts`: register `FINANCE.AUTO_SUSPEND.{RULE_UPDATED,EXECUTED,MEMBER_RESTORED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ scheduled worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 14 (`backend/src/backend-admin/admin-modules/admin-finance/finance-payments`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `receiptNumber:"REC-2026-F9476298"`, `paymentDate:"2026-12-20"`, `receivedByIsJwtActor:true`, `wildcardMatched:1`, `wildcardMiss:0`, `reversedStatus:"REVERSED"`, `doubleReverse409:true`, `unbalancedJournals:0`, `auditCount:2`, `outboxCount:2`, `RESIDUAL_CHECK match:true` `{payments:6,ledger:17,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=46`, `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]` (per-layer limits checked), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`) & `receivedBy` spoofing blocked:** required valid JWT `actorId` (`401`) on both `POST /` and `PATCH /:id/reverse`; always persists `received_by = verifiedActor.actorId` ignoring spoofed client `dto.receivedBy`.
  2. **P0 atomic `audit_logs`, Rule 50 `outbox_events` & balanced ledger:** wrote explicit `id`/`occurred_at` `public.audit_logs` and Rule 50 `public.outbox_events` (`FINANCE.PAYMENT.{CREATED,REVERSED}` v1) in the same DB transaction alongside `BigInt` balanced `DEBIT`/`CREDIT` `public.ledger_entries` journals (`unbalancedJournals: 0`).
  3. **P0 strict date, receipt collision, enum casts & `ESCAPE '\\'`:** added `isValidPaymentCalendarDate` (`2026-02-31 -> 400`), local-safe `formatPaymentDateOnly`, `@Max(Number.MAX_SAFE_INTEGER)` on `amountMinor`/`lateFeeMinor`, collision-resistant `REC-YYYY-HEX8`, explicit `::public.admin_payments_mode_enum` / `::public.admin_payments_status_enum` / `::public.admin_members_fee_status_enum` casts, `ESCAPE '\\'`, and `, p.id DESC` tie-breaker.
  4. **P0/P1 Rule 7/75 split, Swagger, RAG, locales & docs:** split `repository.ts` (`256L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `payments-types/`; qualified `RETURNING` subqueries; set `Idempotency-Key` `required: true` on `PATCH /:id/reverse`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 3 routes; expanded RAG `PII_KEYS` (`studentPhone`, `studentEmail`, `smartId`, `receivedBy`); populated EN/HI Roman Hinglish locales (`6` err / `3` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`7/7 PASS`).
- **Product / host / environment follow-ups (outside Unit 14 writable scope):**
  - Coupon redemption compensation on `reversePayment` (decrementing `admin_coupons.used_count`) awaits owner policy confirmation.
  - `src/core/event-registry.constants.ts`: register `FINANCE.PAYMENT.{CREATED,REVERSED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 15 (`backend/src/backend-admin/admin-modules/admin-finance/finance-referrals`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `balanceAfterVoucher:"8000"`, `authorizedByIsJwtActor:true`, `latestVoucherUtr:"UTR15REF"`, `wildcardMatched:1`, `wildcardMiss:0`, `overdraft409:true`, `missing404:true`, `unbalancedJournals:0`, `auditCount:2`, `outboxCount:2`, `RESIDUAL_CHECK match:true` `{referrals:0,vouchers:0,ledger:17,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `totalFiles=46`, `nonTestNonMigTsCount=16` (Rule 0I target `5-20`), `rule75=[]` (per-layer limits checked), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`) & `authorizedBy` spoofing blocked:** required valid JWT `actorId` (`401`) on both `POST /` and `POST /:id/vouchers`; always persists `authorized_by = verifiedActor.actorId` ignoring spoofed client `dto.authorizedBy`.
  2. **P0 `404` vs `409` distinction & atomic `audit_logs` + Rule 50 `outbox_events`:** `issueVoucher` checks `findReferralBalance` on 0-row debit (`404` missing vs `409` insufficient balance); both mutations commit explicit `id`/`occurred_at` `public.audit_logs`, Rule 50 `public.outbox_events` (`FINANCE.REFERRAL.{CREATED,VOUCHER_ISSUED}` v1), and balanced `BigInt` double-entry `public.ledger_entries` journals (`unbalancedJournals: 0`).
  3. **P0 tenant-tz date filters, strict dates, enum cast & `ESCAPE '\\'`:** replaced `ar.created_at::date` with `TENANT_TZ_CTE` (`libraries.timezone` fallback `'Asia/Kolkata'`), added `isValidReferralCalendarDate` (`2026-02-31 -> 400`) & `dateFrom <= dateTo`, explicit `::public.admin_referral_payout_vouchers_mode_enum` cast, `ESCAPE '\\'`, `, ar.id DESC` & `, v.id DESC` tie-breakers, and qualified `RETURNING` subqueries.
  4. **P0/P1 Rule 7/75 split, mappers, Swagger, RAG, locales & docs:** split `repository.ts` (`280L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `referrals-types/`; replaced identity passthrough `mapper.ts` with real mappers; `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 3 routes; `@Max(MAX_SAFE_INTEGER)`, `@ArrayMaxSize(100)`, `@IsIn(['json','rag'])`; expanded RAG `PII_KEYS` (`referrerPhone`, `referrerEmail`, `referrerCode`, `referredMemberNames`); populated EN/HI Roman Hinglish locales (`6` err / `3` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`7/7 PASS`).
- **Host / schema / environment follow-ups (outside Unit 15 writable scope):**
  - Live `admin_referral_payout_vouchers.mode` is PG enum vs migration `varchar(24)` (applied migration `1796500000011` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `FINANCE.REFERRAL.{CREATED,VOUCHER_ISSUED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 16 (`backend/src/backend-admin/admin-modules/admin-finance/finance-refunds`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `8/8 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `refundsDelta:1`, `ledgerDelta:2`, `auditsDelta:2`, `outboxDelta:2`, `unbalancedJournals:0`, `processedDate:"2026-12-20"`, `RESIDUAL_CHECK match:true` `{refunds:3,ledger:17,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `SERVICE_LINES=289<=300`, `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`) & `processedBy` spoofing blocked:** required valid JWT `actorId` (`401`) on both `POST /` and `PATCH /:id/status`; ignores spoofed client `dto.processedBy` (marked deprecated in DTO).
  2. **P0 `FOR UPDATE`, `404` vs `409`, optional link ownership & atomic `audit_logs` + Rule 50 `outbox_events`:** `createRefund` verifies member + optional `paymentId`/`securityDepositId` ownership in `(libraryId, branchId)`; `updateStatus` locks row via `FOR UPDATE OF r` (`404` missing vs `409` finalized `PROCESSED|DISBURSED|REJECTED`), posts balanced `ledger_entries` (`MEMBER_REFUND_EXPENSE` DEBIT / `CASH_RECEIPTS` CREDIT) on settlement; both mutations write explicit `id`/`occurred_at` `public.audit_logs` and Rule 50 `public.outbox_events` (`FINANCE.REFUND.{CREATED,STATUS_UPDATED}` v1).
  3. **P0 tenant-tz CTE, strict calendar dates, local-safe date formatting, enum casts & `ESCAPE '\\'`:** replaced `r.created_at::date` and `CURRENT_DATE` with `libraries.timezone` CTE (`UTC` fallback); added `isValidRefundCalendarDate` (`2026-02-29 -> 400`), `dateFrom <= dateTo`, `formatRefundDateOnly` local getters, `@Max(Number.MAX_SAFE_INTEGER)`, `@IsIn(['json','rag'])`, explicit `::public.admin_refunds_status_enum` casts, `ESCAPE '\\'`, and `, r.id DESC` tie-breaker.
  4. **P0/P1 Rule 7/75 split, Swagger, RAG, locales & docs:** split `repository.ts` (`225L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `refunds-types/`; compacted `service.ts` to `289L <= 300L` via `emitAuditAndOutbox`; set `Idempotency-Key` `required: true` on `PATCH /:id/status`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 3 routes; expanded RAG `PII_KEYS` (`studentPhone`, `studentEmail`, `smartId`, `processedBy`); populated EN/HI Roman Hinglish locales (`6` err / `3` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and expanded unit tests (`8/8 PASS`).
- **Host / schema / environment follow-ups (outside Unit 16 writable scope):**
  - Duplicate live PG index on `public.admin_refunds (library_id, branch_id, status)`: `"IDX_adm_ref_gym_status"` and `idx_adm_ref_gym_status` (applied migration `1796500000012` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `FINANCE.REFUND.{CREATED,STATUS_UPDATED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 17 (`backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `depositsDelta:1`, `ledgerDelta:5`, `auditsDelta:3`, `outboxDelta:3`, `unbalancedJournals:0`, `refundedDate:"2026-12-20"`, `studentMatchesMember:true`, `RESIDUAL_CHECK match:true` `{deposits:3,ledger:17,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 cross-tenant unqualified `RETURNING` subqueries fixed:** qualified `public.admin_security_deposits.{library_id,branch_id,member_id}` in `RETURNING` subqueries and added `b.library_id = sd.library_id` / `b.library_id = m.library_id` predicates across reads and `memberExists`.
  2. **P0 verified JWT actor (`401`) & `collectedBy` spoofing blocked:** required valid JWT `actorId` (`401`) on both `POST /` and `PATCH /:id/settle`; ignores spoofed client `dto.collectedBy` (optional deprecated in DTO).
  3. **P0 `FOR UPDATE`, `404`/`409`/`400` distinction & atomic `audit_logs` + Rule 50 `outbox_events`:** `settleDeposit` locks row via `FOR UPDATE OF sd` (`404` missing, `409` already settled, `400` `deductionAmountMinor > depositAmountMinor`); keeps balanced `ledger_entries` (collection + `REFUNDED` split / `FORFEITED`); both mutations write explicit `id`/`occurred_at` `public.audit_logs` and Rule 50 `public.outbox_events` (`FINANCE.SECURITY_DEPOSIT.{CREATED,SETTLED}` v1).
  4. **P0 enum casts, local-safe `Date` formatting, tenant-tz `refunded_date`, strict dates & `ESCAPE '\\'`:** explicit `::public.admin_security_deposits_status_enum` casts, local-getter `formatDepositDateOnly` (prevents live IST `2026-12-15T18:30:00.000Z` shift), `libraries.timezone` default for `refunded_date`, `isValidDepositCalendarDate` (`2026-02-29 -> 400`), `dateFrom <= dateTo`, `@Max(Number.MAX_SAFE_INTEGER)`, `@IsIn(['json','rag'])`, `ESCAPE '\\'`, and `, sd.id DESC` tie-breaker.
  5. **P0/P1 Rule 7/75 split, Swagger, RAG, locales & docs:** split `repository.ts` (`218L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `security-deposits-types/`; set `Idempotency-Key` `required: true` on `PATCH /:id/settle`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 3 routes; expanded RAG `PII_KEYS` (`studentPhone`, `smartId`, `collectedBy`); populated EN/HI Roman Hinglish locales (`6` err / `3` msg keys, zero Devanagari); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`), and expanded unit tests (`7/7 PASS`).
- **Host / schema / environment follow-ups (outside Unit 17 writable scope):**
  - Duplicate live PG index on `public.admin_security_deposits (library_id, branch_id, status)`: `"IDX_adm_sec_dep_gym_status"` and `idx_adm_sec_dep_gym_status` (applied migration `1796500000013` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `FINANCE.SECURITY_DEPOSIT.{CREATED,SETTLED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 18 (`backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `lockersDelta:3`, `policiesDelta:1`, `auditsDelta:5`, `outboxDelta:5`, `staffStamped:true`, `studentMatched:true`, `SAVEPOINT` duplicate `23505 -> 409`, `RESIDUAL_CHECK match:true` `{lockers:1,policies:1,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=19` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=6 (match=true)`
- **Key fixes applied:**
  1. **P0 cross-tenant unqualified `RETURNING` subqueries fixed:** qualified `public.admin_lockers.{library_id,branch_id,allotted_member_id}` in `RETURNING` subqueries across single create, bulk create, and update; added `b.library_id = l.library_id` on reads and branch predicate on smartId/name lookup.
  2. **P0 verified JWT actor (`401`), `allotted_by_staff_id` stamp & atomic `audit_logs` + Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 4 mutations (`POST /`, `POST /bulk`, `PATCH /:id`, `PUT /policy`), stamped `allotted_by_staff_id = actorId` when occupying, and committed explicit `id`/`occurred_at` `public.audit_logs` + Rule 50 `public.outbox_events` (`LOCKER.{CREATED,BULK_CREATED,UPDATED,POLICY_UPDATED}` v1).
  3. **P0 `FOR UPDATE`, duplicate active locker guard, soft-deleted bulk skip & enum casts:** `updateLocker` locks row via `FOR UPDATE OF l`, validates branch-scoped member ownership (`404`), prevents duplicate `OCCUPIED` locker (`409`), validates `expiryDate >= allottedDate`; `bulkCreateLockers` checks all codes including soft-deleted rows against non-partial `UQ_adm_lockers_gym_branch_code`; explicit `::public.admin_lockers_status_enum` casts everywhere.
  4. **P0/P1 Rule 7/75 split, domain layering, local Date formatting, `ESCAPE '\\'`, Swagger, RAG, locales & docs:** split `repository.ts` (`341L > 200L`) into `read.repository.ts`, `write.repository.ts`, `policy.repository.ts`, `bulk-write.repository.ts`, facade `repository.ts`, and `matrix-types/`; moved `AdminLockersBulkResultDomain` to `domain.ts`; added local-getter `formatLockerDateOnly`, `isValidLockerCalendarDate`, `@Max(Number.MAX_SAFE_INTEGER)`, `@IsIn(['json','rag'])` + `?format=rag` on both GET routes, `ESCAPE '\\'`, `, l.id ASC` & `, id DESC` tie-breakers; set `Idempotency-Key` `required: true` on all 4 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 6 routes; expanded RAG `PII_KEYS` (`studentPhone`, `smartId`, `allottedByManager`, `allottedByStaffId`); populated EN/HI Roman Hinglish locales (`6` err / `6` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs (`feature.md`, `contract.md`), and expanded unit tests (`6/6 PASS`).
- **Host / schema / environment follow-ups (outside Unit 18 writable scope):**
  - Duplicate live PG index on `public.admin_lockers (library_id, branch_id, status)`: `"IDX_adm_lockers_gym_branch_status"` and `idx_adm_lockers_gym_branch_status` (applied migrations `1796500000014` & `1796500000032` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `LOCKER.{CREATED,BULK_CREATED,UPDATED,POLICY_UPDATED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 19 (`backend/src/backend-admin/admin-modules/admin-members/members-blacklist`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `entriesDelta:1`, `auditsDelta:2`, `outboxDelta:2`, `phoneLinkedMember:true`, `memberAfterBan:"BLOCKED"`, `memberAfterRevoke:"ACTIVE"`, `legacyMapped:"INDISCIPLINE_MISCONDUCT/TEMPORARY_30_DAYS"`, `RESIDUAL_CHECK match:true` `{entries:2,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=3 (match=true)`
- **Key fixes applied:**
  1. **P0 broken phone regex (`'\D'` -> `'\\D'`):** JS template literal evaluated `'\D'` as `'D'`, breaking non-digit stripping in `REGEXP_REPLACE`. Fixed to `'\\D'` and verified live formatted phone `+91-xxxxx-xxxxx` links to the real `admin_members` row (`phoneLinkedMember:true`).
  2. **P0 PG enum mismatch & casts:** normalized legacy DTO values `DISCIPLINE -> INDISCIPLINE_MISCONDUCT` and `TEMPORARY -> TEMPORARY_30_DAYS`; added explicit casts for all 4 `admin_blacklist_entries_*_enum` types plus `::public.admin_members_status_enum`.
  3. **P0 verified JWT actor (`401`), anti-spoofing, `FOR UPDATE`, `404` vs `409` & atomic `audit_logs` + Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on `POST /` and `PATCH /:id/revoke`; ignored spoofed `dto.blacklistedBy`/`dto.pardonedBy`; qualified `RETURNING` subqueries and added `b.library_id = bl.library_id` plus branch/member ownership checks; locked row via `FOR UPDATE OF bl` (`404` missing vs `409` already `REVOKED`); wrote `public.audit_logs` and Rule 50 `public.outbox_events` (`MEMBER.BLACKLISTED`, `MEMBER.BLACKLIST_REVOKED` v1).
  4. **P0/P1 Rule 7/75 split, local Date formatting, tenant-tz dates, `ESCAPE '\\'`, Swagger, RAG, locales & docs:** split `repository.ts` (`230L > 200L`) into `read.repository.ts`, `write.repository.ts`, thin facade `repository.ts`, and `blacklist-types/`; added local-getter `formatBlacklistDateOnly`, `libraries.timezone` default for `blacklisted_on`/`pardon_date`, strict `YYYY-MM-DD`, `@IsIn(['json','rag'])`, `ESCAPE '\\'`, `, bl.id DESC` tie-breaker; set `Idempotency-Key` `required: true` on `PATCH /:id/revoke`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 3 routes; expanded RAG `PII_KEYS` (`phone`, `blacklistedBy`, `pardonedBy`, `firRefNo`); populated EN/HI Roman Hinglish locales (`6` err / `3` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs (`feature.md`, `contract.md`), and expanded unit tests (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 19 writable scope):**
  - Duplicate live PG index on `public.admin_blacklist_entries (library_id, phone)`: `"IDX_adm_blk_gym_phone"` and `idx_adm_blk_gym_phone` (applied migrations `1796500000015` & `1796500000033` untouched per Rule 24).
  - Note: frontend `url_config.ts` declares `DETAIL` (`/:id`) helper currently unused by `admin_members_blacklist_api.ts`; no `GET /:id` route added without contract change request.
  - `src/core/event-registry.constants.ts`: register `MEMBER.BLACKLISTED` / `MEMBER.BLACKLIST_REVOKED` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 20 (`backend/src/backend-admin/admin-modules/admin-members/members-coupons`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `couponsDelta:2`, `auditsDelta:4`, `outboxDelta:4`, `validUntilExact:true`, `recreatedAfterSoftDelete:true`, `SAVEPOINT` duplicate `23505 -> 409`, `RESIDUAL_CHECK match:true` `{coupons:2,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=4 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), `FOR UPDATE` locks & atomic `audit_logs` + Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 3 mutations (`POST /`, `PATCH /:id`, `DELETE /:id`), wrapped in `ds.transaction` with `FOR UPDATE`, committed explicit `id`/`occurred_at` `public.audit_logs` and Rule 50 `public.outbox_events` (`MEMBER.COUPON.{CREATED,UPDATED,DELETED}` v1).
  2. **P0 `maxUses < usedCount` guard, PG enum casts & `int4` bounds:** prevented lowering `maxUses` below `used_count` (`400`); added explicit `::public.admin_coupons_discount_type_enum` and `::public.admin_coupons_status_enum` casts; added `@Max(2147483647)` and `22003 -> 400` mapping.
  3. **P0/P1 `ESCAPE '\\'`, local Date formatting, strict dates, Swagger, split repos, locales & docs:** added local-getter `formatCouponDateOnly`, strict `YYYY-MM-DD`, `@IsIn(['json','rag'])`, `ESCAPE '\\'` on both `search` & `branchApplicability`, `, id DESC` tie-breaker; set `Idempotency-Key` `required: true` on `PATCH /:id` & `DELETE /:id`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes; split repo cleanly into read/write/facade + `coupons-types/`; populated EN/HI Roman Hinglish locales (`6` err / `4` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs (`feature.md`, `contract.md`), and expanded unit tests (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 20 writable scope):**
  - Duplicate live PG index on `public.admin_coupons (library_id, status)`: `"IDX_adm_coupons_gym_status"` and `idx_adm_coupons_gym_status` (applied migrations `1796500000016` & `1796500000034` untouched per Rule 24).
  - Entity declares `@Unique('UQ_adm_coupons_gym_code')` while live DB enforces partial `uq_adm_coupons_gym_code_active` (`WHERE deleted_at IS NULL`).
  - `src/core/event-registry.constants.ts`: register `MEMBER.COUPON.{CREATED,UPDATED,DELETED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 21 (`backend/src/backend-admin/admin-modules/admin-members/members-directory`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `9/9 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `membersDelta:1`, `waiversDelta:1`, `ledgerDelta:6`, `auditsDelta:4`, `outboxDelta:4`, `unbalancedJournals:0`, `joinDateExact:true`, `expiryDateExact:true`, `dueAfterWaiver:"0"`, `SAVEPOINT` duplicate `23505 -> 409`, `RESIDUAL_CHECK match:true` `{members:4,waivers:1,ledger:17,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=18` (17 excl. `contracts/core-contracts.stub.ts`, Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]` (prod source), `localeErrKeys=6 (match=true)`, `localeMsgKeys=8 (match=true)`
- **Key fixes applied:**
  1. **P0 zero silent DB swallows (`getMemberLedger`):** removed all 4 `.catch(() => [])` blocks from `payments`, `incidents`, `auditRows`, and `waivers` queries so DB failures propagate cleanly instead of returning fake empty arrays.
  2. **P0 verified JWT actor (`401`), `FOR UPDATE OF m` locks, atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 4 mutations (`POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/waivers`), locked target rows with `FOR UPDATE OF m`, and wrote `public.audit_logs` + `public.outbox_events` (`MEMBER.{CREATED,UPDATED,WAIVER_GRANTED,DELETED}` v1) inside `ds.transaction`.
  3. **P0 PG enum casts, date safety & resource claims:** added explicit enum casts for `admin_members`, `admin_seats`, `admin_lockers`, `admin_membership_plans`, `admin_payments`, and `admin_blacklist_entries`; added local-getter `formatMemberDateOnly` (IST midnight safe), strict calendar-date validation, `expiryDate >= joinDate` on create **and** update, tenant-tz `allotted_date` on locker claim, typed `AdminMembersDirectoryConflictException` replacing raw `ConflictException`, and empty-insert guard before updating member/ledger in `insertMemberWaiverAndLedger`.
  4. **P1 Rule 75 repo split, `ESCAPE '\\'`, RNG codes, RAG PII, Swagger, locales & docs:** split `base.repository.ts` into `read`/`write`/`ledger` + thin facade and deleted unused `admin-members-directory-base.repository.ts`; upgraded codes from `randomInt` to `randomBytes` (`MEM-HEX6`, `WAV-YYYY-HEX8`); added `ESCAPE '\\'` on `ILIKE` + `, m.id DESC` tie-breaker; added `masterUserId`/`master_user_id` stripping in RAG mapper + `?format=rag` on `GET /:id`; set `Idempotency-Key` `required: true` on all 4 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 8 routes; populated EN/HI Roman Hinglish locales (`6` err / `8` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, `members-directory-backend-contract.md`, `members-directory-backend-feature.md`, and expanded unit tests (`9/9 PASS`).
- **Host / schema / environment follow-ups (outside Unit 21 writable scope):**
  - Duplicate live PG indexes on `public.admin_members`: `IDX_adm_members_gym_branch_status` / `idx_adm_members_gym_branch_status` and `IDX_adm_members_master_user` / `idx_adm_members_master_user` (applied migrations `1796500000017` & `1796500000035` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `MEMBER.{CREATED,UPDATED,WAIVER_GRANTED,DELETED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 22 (`backend/src/backend-admin/admin-modules/admin-members/members-enquiries`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `25 ✅ / 0 ❌ / 5 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `enquiriesDelta:1`, `followUpsDelta:1`, `auditsDelta:4`, `outboxDelta:4`, `enquiryDate:"2026-12-20"`, `followUpDateExact:true`, `lostReasonCleared:true`, cross-tenant `convertedMemberId -> 404`, `RESIDUAL_CHECK match:true` `{enquiries:4,follow_ups:0,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=16` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=7 (match=true)`
- **Key fixes applied:**
  1. **P0 live PG `42P08` crash fix (`PATCH /:id/status`):** qualified `$3::varchar` and `$4::varchar` in `SET status = $3::varchar, lost_reason = CASE WHEN $3::varchar = 'LOST' THEN COALESCE($4::varchar, lost_reason) ELSE NULL END` (previously PostgreSQL threw `42P08 inconsistent types deduced for parameter $3` on every status update).
  2. **P0 verified JWT actor (`401`), `FOR UPDATE OF e` locks, atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 3 mutations (`POST /`, `PATCH /:id/status`, `POST /:id/follow-ups`), wrapped `updateStatus`/`addFollowUp` in `ds.transaction` with `FOR UPDATE OF e`, verified `convertedMemberId` tenant ownership (`404`), and committed `public.audit_logs` + `public.outbox_events` (`MEMBER.ENQUIRY.{CREATED,STATUS_UPDATED,FOLLOW_UP_ADDED}` v1).
  3. **P0 PG enum cast, tenant-tz date default & `ESCAPE '\\'`:** added explicit `::public.admin_staff_status_enum` cast on `listStaffOptions`, tenant-tz default `enquiry_date` (fallback `Asia/Kolkata`), local-getter `formatEnquiryDateOnly`, strict `YYYY-MM-DD` regex + calendar-date check, and `ESCAPE '\\'` on `ILIKE`.
  4. **P1 Rule 75 repo split, Swagger, RAG PII, locales & docs:** split `repository.ts` (`267L > 200L`) into `read`/`write`/`facade` + `enquiries-types/`; removed unused imports in `enquiry.entity.ts`; added `, e.id DESC`/`, id DESC`/`, id ASC` tie-breakers; replaced raw `InternalServerErrorException` with typed exceptions + PG error mapping (`23505->409`, `22P02/22003/23503/23514->400`, safe `500`); set `Idempotency-Key` `required: true` on `PATCH :id/status`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 7 routes; preserved envelope on `GET /?format=rag` and added `?format=rag` on `GET /:id` (stripping `address`/`dob`/`documents`); populated EN/HI Roman Hinglish locales (`6` err / `7` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, `members-enquiries-backend-contract.md`, `members-enquiries-backend-feature.md`, and expanded unit tests (`7/7 PASS`).
- **Host / schema / environment follow-ups (outside Unit 22 writable scope):**
  - Live PG `admin_enquiries.status` is `character varying` while entity declares `enum` (`AdminEnquiryStatus`); duplicate live PG indexes on `admin_enquiries` (`IDX_adm_enq_gym_branch_status`/`idx_adm_enq_gym_branch_status`) and `admin_enquiry_follow_ups` (`IDX_adm_enq_fu_enquiry_id`/`idx_adm_enq_fu_enquiry_id`); applied migration `1796500000018` untouched per Rule 24.
  - `src/core/event-registry.constants.ts`: register `MEMBER.ENQUIRY.{CREATED,STATUS_UPDATED,FOLLOW_UP_ADDED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 23 (`backend/src/backend-admin/admin-modules/admin-members/members-plans`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `25 ✅ / 0 ❌ / 5 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `plansDelta:2`, `pricingRulesDelta:1`, `auditsDelta:6`, `outboxDelta:6`, `recreatedAfterSoftDelete:true`, `pricingRulesUpdatedValue:250`, `SAVEPOINT` dup `23505 -> 409`, re-delete `404`, `RESIDUAL_CHECK match:true` `{plans:3,pricing_rules:0,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=17` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=6 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), `FOR UPDATE OF p` locks, atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 4 mutations (`PUT /pricing-rules`, `POST /`, `PATCH /:id`, `DELETE /:id`), wrapped all 4 in `ds.transaction` with `FOR UPDATE OF p` on update/delete, and committed `public.audit_logs` + `public.outbox_events` (`ADMIN.MEMBERS_PLANS.{CREATED,UPDATED,DELETED,PRICING_RULES_UPDATED}` v1).
  2. **P0 PG enum casts, `ESCAPE '\\'` & bounds:** added explicit `::public.admin_membership_plans_status_enum` and `::public.admin_members_status_enum` casts, qualified `p.` aliases, `ESCAPE '\\'` on `ILIKE`, `, p.id DESC` tie-breaker, `@Max(Number.MAX_SAFE_INTEGER)` / `@Max(2147483647)` bounds, non-blank checks on `updatePlan`, and finite non-negative integer check on `shiftRatesMinor`.
  3. **P1 Rule 75 splits, error mapping, Swagger, RAG PII, locales & docs:** split `dto.ts` (`222L > 150L`) into `admin-members-plans.dto.ts` (`146L`) + `admin-members-plans-pricing-rules.dto.ts` (`97L`); split `repository.ts` (`213L > 200L`) into `read` (`91L`) / `write` (`143L`) / `facade` (`72L`) + `plans-types/`; replaced raw `InternalServerErrorException` with typed exceptions + PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`); set `Idempotency-Key` `required: true` on all 4 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 6 routes; preserved envelope on `GET /?format=rag` + stripped `address`/`dob`/`documents`; populated EN/HI Roman Hinglish locales (`6` err / `6` msg keys); updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, `members-plans-backend-contract.md`, `members-plans-backend-feature.md`, and expanded unit tests (`6/6 PASS`).
- **Host / schema / environment follow-ups (outside Unit 23 writable scope):**
  - Duplicate live PG index on `public.admin_membership_plans (library_id, status)`: `"IDX_adm_mem_plans_gym_status"` and `idx_adm_mem_plans_gym_status` (applied migrations `1796500000019`, `1796500000031`, `1796500000036` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `ADMIN.MEMBERS_PLANS.{CREATED,UPDATED,DELETED,PRICING_RULES_UPDATED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 24 (`backend/src/backend-admin/admin-modules/admin-seats/seats-management`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `25 ✅ / 0 ❌ / 5 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `seatsDelta:2`, `auditsDelta:4`, `outboxDelta:4`, `recreatedAfterSoftDelete:true`, `maintenanceDateExact:true`, `SAVEPOINT` dup `23505 -> 409`, foreign `shiftId -> 404`, re-delete `404`, `RESIDUAL_CHECK match:true` `{seats:9,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=4 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), `FOR UPDATE OF s` locks, atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 3 mutations (`POST /`, `PATCH /:id`, `DELETE /:id`), wrapped `updateSeat` & `deleteSeat` in `ds.transaction` with `FOR UPDATE OF s` (closing occupant-check race on delete), added `shiftExists` tenant ownership check (`404`), and committed `public.audit_logs` + `public.outbox_events` (`ADMIN.SEATS_MANAGEMENT.{CREATED,UPDATED,DELETED}` v1).
  2. **P0 PG enum casts & invalid member status `'EXPIRING'` `22P02` fix:** added explicit `::public.admin_seats_status_enum` casts and `m.status = 'ACTIVE'::public.admin_members_status_enum` (live PG test caught `22P02 invalid input value for enum admin_members_status_enum: "EXPIRING"` — fixed in both read & write repos).
  3. **P1 `ESCAPE '\\'`, dates, errors, Swagger, RAG PII, locales & docs:** added `escapeSeatLikePattern` + `ESCAPE '\\'`, `, s.id ASC` / `, m.id DESC` tie-breakers, local-getter `formatSeatDateOnly`, strict `YYYY-MM-DD` regex + calendar-date check, non-blank `seatCode` check on `updateSeat`, `@IsIn(['json','rag'])`, typed exceptions + PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`), `Idempotency-Key` `required: true` on all 3 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes, envelope-preserving `GET /?format=rag` + `assignedTo` PII stripping, `management-types/`, EN/HI Roman Hinglish locales (`6` err / `4` msg keys), `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs, and expanded unit tests (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 24 writable scope):**
  - Duplicate live PG index on `public.admin_seats (library_id, branch_id, status)`: `"IDX_adm_seats_gym_branch_status"` and `idx_adm_seats_gym_branch_status` (applied migrations `1796500000020`, `1796500000037` untouched per Rule 24).
  - `src/core/event-registry.constants.ts`: register `ADMIN.SEATS_MANAGEMENT.{CREATED,UPDATED,DELETED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 25 (`backend/src/backend-admin/admin-modules/admin-seats/seats-matrix`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `25 ✅ / 0 ❌ / 5 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `seatsDelta:1`, `membersDelta:1`, `auditsDelta:5`, `outboxDelta:5`, `allocatedMember:true`, `SAVEPOINT` dup `23505 -> 409`, re-allocate/FREE conflict `-> 409`, foreign `shiftId -> 404`, `RESIDUAL_CHECK match:true` `{seats:9,members:4,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=16` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=7 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), `FOR UPDATE OF s` locks, atomic `FREE` locker claim, `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on all 5 mutations (`POST /seats`, `PATCH /:id/status`, `POST /:id/allocate`, `POST /:id/vacate`, `PATCH /:id/shift`), locked seats with `FOR UPDATE OF s`, verified `branchExists`/`shiftExists`, guarded locker claim with `status = 'FREE'::public.admin_lockers_status_enum AND allotted_member_id IS NULL` (`409`), and committed `public.audit_logs` + `public.outbox_events` (`ADMIN.SEATS_MATRIX.{SEAT_CREATED,STATUS_UPDATED,SEAT_ALLOCATED,SEAT_VACATED,SHIFT_UPDATED}` v1).
  2. **P0 PG enum casts & tenant-tz dates:** fixed invalid `'EXPIRING'` against `admin_members_status_enum` (`status = 'ACTIVE'::public.admin_members_status_enum`), added explicit casts for `admin_seats`, `admin_members`, `admin_membership_plans`, and `admin_lockers`, replaced host `CURRENT_DATE`/UTC expiry with tenant `libraries.timezone` (fallback `Asia/Kolkata`).
  3. **P1 Rule 75 splits, errors, Swagger, RAG PII, locales & docs:** split `repository.ts` (`450L > 200L`) into `read` (`138L`) / `write` (`133L`) / `allocation` (`139L`) / `facade` (`90L`) + `matrix-types/`; compacted `service.ts` (`315L -> 266L`); replaced identity passthrough mapper with `formatMatrixDateOnly`, `isValidMatrixCalendarDate`, `mapMatrixCellRow`; replaced raw `ConflictException`/`InternalServerErrorException` with typed exceptions + PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`); parallelized `getMatrixOptions` via `Promise.all` + tie-breakers; set `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 7 routes, preserved envelope on `GET /?format=rag`, extended RAG PII stripping, populated EN/HI Roman Hinglish locales (`6` err / `7` msg keys), updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs, and expanded unit tests (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 25 writable scope):**
  - Shared `public.admin_seats` table has duplicate live index `"IDX_adm_seats_gym_branch_status"` / `idx_adm_seats_gym_branch_status` (noted under Unit 24; `seats-matrix` owns no migrations).
  - `src/core/event-registry.constants.ts`: register `ADMIN.SEATS_MATRIX.{SEAT_CREATED,STATUS_UPDATED,SEAT_ALLOCATED,SEAT_VACATED,SHIFT_UPDATED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 26 (`backend/src/backend-admin/admin-modules/admin-settings/settings-branches`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 4 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `settingsDelta:1`, `auditsDelta:2`, `outboxDelta:2`, `listCount:1`, `partialPreserved:true`, foreign branch `-> 404`, `RESIDUAL_CHECK match:true` `{settings:1,audits:137,outbox:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=2 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` (`401`) on `PUT /:branchId`, committed `public.audit_logs` + `public.outbox_events` (`ADMIN.SETTINGS_BRANCHES.UPDATED` v1) in the same transaction.
  2. **P0 live PG enum parity & stale spec fix:** confirmed live PG `admin_branch_settings.status` is `public.admin_branch_settings_status_enum` (no duplicate indexes!); cast `abs.status::text` in `read`/`write` SQL and corrected the stale unit test assertion that checked `=== false`.
  3. **P1 email validation, errors, tie-breaker, Swagger, RAG PII, locales & docs:** added email regex check (`400`) on non-empty `email`/`supportEmail`, replaced raw `InternalServerErrorException` with typed exceptions + PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`), added `, b.id ASC` tie-breaker, set `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on `PUT /:branchId`, `@IsIn(['json','rag'])`, preserved envelope on `GET /?format=rag`, stripped `address`/`managerName`/`manager`/`wifiPassword` in RAG mapper, populated EN/HI Roman Hinglish locales (`6` err / `2` msg keys), updated `contracts/required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, docs, and unit tests (`4/4 PASS`).
- **Host / environment follow-ups (outside Unit 26 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.SETTINGS_BRANCHES.UPDATED` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 27 (`backend/src/backend-admin/admin-modules/admin-settings/settings-profile`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `23 ✅ / 0 ❌ / 7 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `profileDelta:1`, `auditsDelta:5`, `outboxDelta:5`, `restoredAfterSoftDelete:true`, `dirTempPasswordCleared:true`, `sessionRevoked:true`, `historyCount:1`, `subscriptionStatus:"Active"`, zero `pg@9` warnings, `RESIDUAL_CHECK match:true` `{admin_profile_settings:1,users:38,user_sessions:93,user_login_attempts:148,superadmin_users_directory_records:9,audit_logs:137,outbox_events:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=18` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=7 (match=true)`
- **Key fixes applied:**
  1. **P0 silent DB error swallows removed (`Rule 03`):** removed `.catch(() => [])` in `findLibraryFallback` and `findSubscriptionSummary`, removed `safeCount` catch-return-`0`, and removed silent catch around `superadmin_users_directory_records` sync in `updateUserPassword`.
  2. **P0 verified actor (`401`), `FOR UPDATE`, atomic `audit_logs` & Rule 50 `outbox_events`:** added `assertActor` (`AdminSettingsProfileUnauthorizedException`) on `PATCH /`, `PATCH /password`, `DELETE /sessions/:sessionId`; added `findForUpdate`; matched `ON CONFLICT (library_id)` to live `UQ_adm_prof_set_library_id` (plus `deleted_at = NULL` restore and boolean `$11`/`$12` guards so omitted `logoUrl`/`bio` are preserved); wrote `public.audit_logs` + `public.outbox_events` (`ADMIN.SETTINGS_PROFILE.{UPDATED,PASSWORD_CHANGED,SESSION_REVOKED}`) transactionally.
  3. **P1 Rule 75 splits & sequential PG quota queries:** split `findSubscriptionSummary` into `profile-repositories/admin-settings-profile-subscription.repository.ts` with sequential `await` counts (eliminating `pg@9` overlapping `client.query` warning), extracted pure helpers into `profile-domain/admin-settings-profile-password.helper.ts`, and compacted `admin-settings-profile.service.ts` (`346L -> <=300L`, `rule75=[]`).
  4. **P1 validation, errors, Swagger, RAG PII, locales & docs:** added `logoUrl` regex (`http/https` or relative path), `@IsIn(['json','rag'])`, PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`), replaced raw `UnauthorizedException`/`InternalServerErrorException` with typed exceptions, deterministic `, id DESC` / `, sub.id DESC` tie-breakers, `Idempotency-Key` `required: true` on all 3 mutations, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 7 routes, envelope-preserving `GET /?format=rag` + stripped `licenseKey`/`address`/`dob`/`documents`, populated EN/HI Roman Hinglish locales (`6` err / `7` msg keys), updated `contracts/required-core-contracts.json` (`1/7`), `AI_REPAIR_SCOPE.md`, `settings-profile-backend-{contract,feature}.md`, and rewrote `admin-settings-profile.spec.ts` (`7/7 PASS`).
- **Host / legacy / environment follow-ups (outside Unit 27 writable scope):**
  - `updateUserPassword` retains legacy direct write to `public.superadmin_users_directory_records` (`is_temporary_password = false`) without silent error swallow — owner decision needed to keep vs migrate to an outbox consumer.
  - `src/core/event-registry.constants.ts`: register `ADMIN.SETTINGS_PROFILE.{UPDATED,PASSWORD_CHANGED,SESSION_REVOKED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Note: live PG `admin_profile_settings` has zero duplicate indexes.

## Unit 28 (`backend/src/backend-admin/admin-modules/admin-settings/settings-security`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `24 ✅ / 0 ❌ / 6 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `policyDelta:1`, `auditsDelta:6`, `outboxDelta:6`, `restoredAfterSoftDelete:true`, `fraudAlertSeverity:"HIGH_RISK"`, `otherRevokedCount:1`, `lockedThenUnlocked:true`, `ev2faCount:2`, `evAccountCount:3`, `targetedInvalidations:4`, `RESIDUAL_CHECK match:true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=19` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=10 (match=true)`
- **Key fixes applied:**
  1. **P0 PG `42P08` & `ON CONFLICT (library_id)` fixes:** cast `$3::text`/`$4::text` in `updateUserLockStatus` preventing live PG `42P08`; matched `ON CONFLICT (library_id)` to live `UQ_adm_sec_pol_library_id` with `deleted_at = NULL` restore; cast `fa.severity::text` and enforced `b.library_id = fa.library_id` in fraud alert join.
  2. **P0 expired-session bulk revoke bug (caught by live PG):** added `AND (s.expires_at IS NULL OR s.expires_at > NOW())` to `revokeOtherSessions` so it matches `listActiveSessions` 1:1 (`revokedCount: 1` instead of `2` phantom expired row).
  3. **P0 targeted cache invalidation (multi-tenant perf/isolation):** replaced global `authContext.invalidateAllSessions()` with per-session `authContext.invalidateSession(row.user_id, row.id)`.
  4. **P0 mandatory verified actor (`401`), `FOR UPDATE`, `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` on all 4 mutations, added `findPolicyForUpdate`, wrote atomic `public.audit_logs` + `public.outbox_events` (`POLICY_UPDATED`, `SESSION_REVOKED`, `OTHER_SESSIONS_REVOKED`, `USER_STATUS_UPDATED`).
  5. **P1 Rule 75 splits, event category parity, validation, Swagger, RAG, locales & docs:** split `read` into `read` + `session-read`, `write` into `write` + `session-write`, `mapper` into `mapper` + `event.mapper`, added `security-types/`, compacted `service.ts` (`376L -> <=300L`, `rule75=[]`), aligned `listSecurityEvents` SQL `account` filter with `resolveEventCategory`, added `ipAllowlist` IP/CIDR regex, `@IsIn(['json','rag'])`, PG error mapping (`23505->409`, `22P02/22003/23503/23514->400`, safe `500`), typed exceptions, deterministic tie-breakers, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 10 routes, envelope-preserving `GET /policy?format=rag`, EN/HI Roman Hinglish locales (`6` err / `10` msg keys), `contracts/required-core-contracts.json` (`1/7`), `AI_REPAIR_SCOPE.md`, `settings-security-backend-{contract,feature}.md`, and `admin-settings-security.spec.ts` (`6/6 PASS`).
- **Host / environment follow-ups (outside Unit 28 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.SETTINGS_SECURITY.{POLICY_UPDATED,SESSION_REVOKED,OTHER_SESSIONS_REVOKED,USER_STATUS_UPDATED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Note: live PG `admin_security_policies` & `admin_security_fraud_alerts` have zero duplicate indexes.

## Unit 29 (`backend/src/backend-admin/admin-modules/admin-settings/settings-support`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `23 ✅ / 0 ❌ / 6 ⚠️ / 5 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `ticketsDelta:1`, `auditsDelta:1`, `outboxDelta:1`, `mappedPriority:"URGENT"`, `ticketCodeFormatOk:true`, `draftExcludedInSql:true`, `announcementsCount:1`, `RESIDUAL_CHECK match:true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=6 (match=true)`, `localeMsgKeys=4 (match=true)`
- **Key fixes applied:**
  1. **P0 verified JWT actor (`401`), atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT `actorId` on `POST /api/v1/admin/support` and committed `public.audit_logs` + `public.outbox_events` (`ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`) in the same transaction.
  2. **P0 PG enum casts & live parity:** added `::text::public.admin_support_tickets_priority_enum`, `'OPEN'::public.admin_support_tickets_status_enum`, and `priority::text`/`status::text` projections (live PG confirmed zero duplicate indexes on `admin_support_tickets`).
  3. **P1 FE parity, SQL filtering, ticket code collision safety, Swagger, RAG, locales & docs:** accepted case-insensitive priority (`low|medium|high|critical|urgent` -> `URGENT` for `CRITICAL`), filtered `ARCHIVED`/`DELETED`/`DRAFT` announcements in SQL before `LIMIT`, upgraded `ticketCode` to `SUP-${randomBytes(3).hex}`, added `, id DESC` tie-breakers, `mapPgError` (`23505->409`, `22P02/22003/23503/23514->400`, safe `500`), typed exceptions (`Unauthorized`, `messageKey`, `validationErrors`), `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes, envelope-preserving `?format=rag` on `GET /` and `GET /:id`, `support-types/`, EN/HI Roman Hinglish locales (`6` err / `4` msg keys), updated `contracts/required-core-contracts.json` (`0/7`), `AI_REPAIR_SCOPE.md`, `settings-support-backend-{contract,feature}.md`, and `admin-settings-support.spec.ts` (`5/5 PASS`).
- **Host / environment follow-ups (outside Unit 29 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 30 (`backend/src/backend-admin/admin-modules/admin-shifts/shifts-gap`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `20 ✅ / 0 ❌ / 3 ⚠️ / 11 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN READ ONLY ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `count:3`, `branchCount:3`, `otherTenantZero:true`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=11` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `localeErrKeys=3 (match=true)`, `localeMsgKeys=1 (match=true)`
- **Key fixes applied:**
  1. **P0 PG enum cast & deterministic ordering:** added `m.status = 'ACTIVE'::public.admin_members_status_enum`, `s.monthly_price_minor::text`, and `, s.id ASC` tie-breaker in `admin-shifts-gap-read.repository.ts`.
  2. **P1 real mapper, types, envelope RAG, Swagger, errors, locales & docs:** replaced identity passthrough `AdminShiftsGapMapper` with typed `toDomain()` + `gap-types/admin-shifts-gap.types.ts`, wired in `ShiftsGapModule`, preserved response envelope on `?format=rag`, added `@IsIn(['json','rag'])`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`, `messageKey`/`validationErrors`, PG `22P02/22003/23503/23514 -> 400` mapping, EN/HI Roman Hinglish locales (`3` err / `1` msg keys), updated `contracts/required-core-contracts.json` (`0/7`), `AI_REPAIR_SCOPE.md`, `shifts-gap-backend-{contract,feature}.md`, and `admin-shifts-gap.spec.ts` (`4/4 PASS`).
- **Host / environment follow-ups (outside Unit 30 writable scope):**
  - Global exception filter `validationErrors`/`messageKey` forwarding and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 31 (`backend/src/backend-admin/admin-modules/admin-shifts/shifts-management`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `25 ✅ / 0 ❌ / 5 ⚠️ / 4 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `shiftsDelta:1`, `auditsDelta:3`, `outboxDelta:3`, `dupConflict:true`, `reDeleteNotFound:true`, `RESIDUAL_CHECK match:true` `{admin_shifts:5,audit_logs:137,outbox_events:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=15` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `enErrCount=6, hiErrCount=6 (errParity=true)`, `enMsgCount=4, hiMsgCount=4 (msgParity=true)`
- **Key fixes applied:**
  1. **P0 verified actor (`401`), `FOR UPDATE` locking, atomic `audit_logs` & Rule 50 `outbox_events`:** added `extractActor` in command controller + mandatory `assertActor` (`AdminShiftsManagementUnauthorizedException`) on `POST`, `PATCH /:id`, `DELETE /:id`; added `findByIdForUpdate` before `updateShift` and before `hasActiveMembers`/`softDeleteShift`; added `writeAuditLog` & `writeOutboxEvent` (`ADMIN.SHIFTS_MANAGEMENT.{CREATED,UPDATED,DELETED}`) inside `ds.transaction`.
  2. **P0 PG enum cast & error mapping:** added `::public.admin_members_status_enum` casts in `read.repository.ts`, replaced raw `InternalServerErrorException` with `TransactionFailedException`, added `extractShiftPgErrorCode` handling `driverError?.code` (`23505->409`, `22P02/22003/23503/23514->400`, safe `500`), and confirmed live `UQ_adm_shifts_gym_branch_name` has zero duplicate indexes.
  3. **P1 business rules, determinism, Swagger, RAG, types, locales & docs:** rejected zero-minute shifts (`startTime === endTime`) while allowing overnight shifts (`22:00 - 06:00`), added `, s.id ASC` tie-breaker, `@IsIn(['json','rag'])`, `Idempotency-Key` `required: true` on all 3 mutations matching FE, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes, envelope-preserving `GET /?format=rag`, `management-types/admin-shifts-management.types.ts`, Roman Hinglish EN/HI locales (`6` err / `4` msg keys, zero Devanagari), updated `contracts/required-core-contracts.json` (`0/7`), `AI_REPAIR_SCOPE.md`, `shifts-management-backend-{contract,feature}.md`, and `admin-shifts-management.spec.ts` (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 31 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.SHIFTS_MANAGEMENT.{CREATED,UPDATED,DELETED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Note: live PG `UQ_adm_shifts_gym_branch_name` is non-partial on `(library_id, branch_id, name)` (zero duplicate indexes).

## Unit 32 (`backend/src/backend-admin/admin-modules/admin-staff/staff-attendance`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `attDelta:1`, `leavesDelta:1`, `rosterDelta:1`, `auditsDelta:5`, `outboxDelta:5`, `dateExact:true`, `reDecideConflict:true`, `crossTenantZero:true`, `RESIDUAL_CHECK match:true` `{att:0,leaves:0,roster:0,audit_logs:137,outbox_events:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=17` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `enErrCount=6, hiErrCount=6 (errParity=true)`, `enMsgCount=8, hiMsgCount=8 (msgParity=true)`
- **Key fixes applied:**
  1. **P0 `pg` `DATE` corruption fix:** replaced `String(row.*_date).slice(0, 10)` with local-midnight safe `formatAttendanceDateOnly` + `isValidAttendanceCalendarDate` (`2026-02-31` rejected).
  2. **P0 verified JWT actor (`401`), `FOR UPDATE`, atomic `audit_logs` & Rule 50 `outbox_events` (caught live `23502` `schema_version`):** added `extractActor` + mandatory `assertActor` across all 5 mutations, `findLeaveForUpdate` (`FOR UPDATE`), and transactional `writeAuditLog`/`writeOutboxEvent` (`ADMIN.STAFF_ATTENDANCE.{MARKED,REGULARIZED,ROSTER_SAVED,LEAVE_REQUESTED,LEAVE_DECIDED}` with `schema_version = 1`, `status = 'PENDING'`, `aggregate_id::uuid` — caught live PG `23502` missing `schema_version` and fixed!).
  3. **P0 concern-split repos, barrel removal & Rule 75 limits:** replaced `base.repository.ts` (`233L > 200L`) + `repository.ts` with `read.repository.ts` + `write.repository.ts`, extracted `attendance-types/admin-staff-attendance.types.ts`, removed barrel re-export from `admin-staff-attendance.dto.ts`, compacted `mapper.ts` (`121L -> <=120L`) and `service.ts` (`389L -> <=300L`, `rule75=[]`).
  4. **P1 PG enum casts, DTO bounds, Swagger, RAG envelope, locales & docs:** added `::public.admin_staff_attendance_status_enum`, `::public.admin_staff_leave_requests_{leave_type,status}_enum` casts, deterministic `, id DESC` tie-breakers, `extractAttendancePgErrorCode` (`driverError?.code`), `totalHours` regex + `<=24`, `checkOutAt >= checkInAt`, `daysActive` `ArrayMaxSize(7)`, `daysCount` `Max(366)`, `@IsIn(['json','rag'])`, `Idempotency-Key` `required: true` on all 5 mutations (matching FE `decideAdminStaffLeave`), `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 8 routes, envelope-preserving `GET /?format=rag`, populated EN/HI Roman Hinglish locales (`6` err / `8` msg keys, zero Devanagari), updated `contracts/required-core-contracts.json` (`0/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and `admin-staff-attendance.spec.ts` (`6/6 PASS`).
- **Host / schema / environment follow-ups (outside Unit 32 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.STAFF_ATTENDANCE.{MARKED,REGULARIZED,ROSTER_SAVED,LEAVE_REQUESTED,LEAVE_DECIDED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Schema drift note: applied migration `1796500000026-AdminStaffAttendance-CreateTables.ts` (untouched per Rule 24) uses `varchar` + `CHECK` + partial `UQ_adm_stf_att_staff_dt`, whereas live PG uses PG enums + non-partial `UQ_adm_stf_att_staff_dt` (zero duplicate indexes on all 3 tables).

## Unit 33 (`backend/src/backend-admin/admin-modules/admin-staff/staff-directory`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `staffDelta:1`, `usersDelta:1`, `sessionsDelta:2`, `auditsDelta:5`, `outboxDelta:5`, `dupConflict:true`, `expiredExcluded:true`, `targetedInvalidations:1`, `RESIDUAL_CHECK match:true` `{staff:12,users:38,sessions:93,audit_logs:137,outbox_events:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=19` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `enErrCount=6, hiErrCount=6 (errParity=true)`, `enMsgCount=10, hiMsgCount=10 (msgParity=true)`
- **Key fixes applied:**
  1. **P0 real PG `42702` crash in `revokeStaffSessionInDb` (caught by live PG):** `UPDATE public.user_sessions us ... FROM public.admin_staff s` used unqualified `revision = revision + 1` (ambiguous between both tables -> 500!). Fixed to `revision = us.revision + 1` and added regression assertion.
  2. **P0 targeted session invalidation & unexpired-session filters:** replaced global `authContext.invalidateAllSessions()` with targeted `invalidateSession(userId, sessionId)`; added `(us.expires_at IS NULL OR us.expires_at > NOW())` in `queryStaffSessions`, `revokeStaffSessionInDb`, `updateStaff`, `softDeleteStaff`, and `resetStaffPassword`.
  3. **P0 mandatory verified JWT actor (`401`), `FOR UPDATE`, atomic `audit_logs` & Rule 50 `outbox_events`:** required valid JWT actor on all 5 mutations, added `findStaffForUpdate` before `updateStaff`/`deleteStaff`, wrote atomic `public.audit_logs` + `public.outbox_events` (`ADMIN.STAFF_DIRECTORY.{CREATED,UPDATED,STATUS_CHANGED,DELETED,PASSWORD_RESET,SESSION_REVOKED}` with `schema_version=1, status='PENDING', aggregate_id::uuid`), never logging plaintext password or hashes.
  4. **P0 concern-split repositories, barrel removal & Rule 75 limits:** split `base.repository.ts` (`439L`) + `repository.ts` (`209L`) into `read`, `write`, `identity`, and compacted `audit-queries` (`225L -> <=200L`), extracted `directory-types/` and `directory-domain/admin-staff-directory-password.helper.ts`, removed barrel re-exports from `dto.ts`, compacted `service.ts` (`459L -> <=300L`, `rule75=[]`).
  5. **P1 PG enum casts, non-partial UQ duplicate check, Swagger, RAG envelope, locales & docs:** added `::public.admin_staff_status_enum` casts, checked soft-deleted rows in `hasDuplicateStaff` + `driverError?.code` `23505->409`, deterministic `, id DESC` tie-breakers on all 4 list queries, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 10 routes, envelope-preserving `GET /?format=rag`, populated EN/HI Roman Hinglish locales (`6` err / `10` msg keys, zero Devanagari), updated `contracts/required-core-contracts.json` (`1/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md` now documenting all 10 routes, `forbidden.md`), and `admin-staff-directory.spec.ts` (`7/7 PASS`).
- **Host / legacy / schema / environment follow-ups (outside Unit 33 writable scope):**
  - `resetStaffPassword` retains transparent direct write to `public.superadmin_users_directory_records` (no silent swallow) — owner decision needed to keep vs migrate to outbox consumer.
  - `listStaff` retains legacy `syncMissingLibraryManagers` backfill on read (preserved per Gate 1).
  - `src/core/event-registry.constants.ts`: register `ADMIN.STAFF_DIRECTORY.*` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Schema drift note: applied migration `1796500000027` (untouched per Rule 24) uses `varchar` + partial UQ, whereas live PG uses PG enum + non-partial UQ (zero duplicate indexes on `admin_staff`).

## Unit 34 (`backend/src/backend-admin/admin-modules/admin-staff/staff-payroll`)
- **Date:** 2026-12-20
- **Checklist Totals (`01–34`):** `26 ✅ / 0 ❌ / 5 ⚠️ / 3 —` (`= 34`)
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live PostgreSQL `BEGIN ... ROLLBACK` test:** `PASS` (`PG_EXIT=0`, `payrollsDelta:1`, `ledgerDelta:2`, `auditsDelta:2`, `outboxDelta:2`, `netAmountExact:true`, `dupConflict:true`, `reDisburseConflict:true`, `ledgerBalanced:true`, `crossTenantZero:true`, `RESIDUAL_CHECK match:true` `{payrolls:0,ledger:17,audit_logs:137,outbox_events:156}`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Static hygiene scan:** `nonTestNonMigTsCount=14` (Rule 0I target `5-20`), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `hygiene=[]`, `silentCatches=[]`, `siblingImports=[]`, `relativeImports=[]`, `barrels=[]`, `missingHeaders=[]`, `enErrCount=6, hiErrCount=6 (errParity=true)`, `enMsgCount=4, hiMsgCount=4 (msgParity=true)`
- **Key fixes applied:**
  1. **P0 mandatory verified JWT actor (`401`), strict transactional execution & Rule 50 `outbox_events`:** removed `normalizeActorId` (`null`) and non-transactional `createPayroll` fallback; enforced `assertActor` (`401`), `FOR UPDATE` locking (`findPayrollForUpdate`), atomic `public.audit_logs` + `public.outbox_events` (`ADMIN.STAFF_PAYROLL.{CREATED,DISBURSED}` with `schema_version=1, status='PENDING', aggregate_id::uuid`), and balanced immutable double-entry `public.ledger_entries` (`DEBIT STAFF_PAYROLL_EXPENSE` / `CREDIT CASH_RECEIPTS`).
  2. **P0 concern-split repositories & Rule 75 limits:** split `repository.ts` (`232L > 200L`) into `read.repository.ts` + `write.repository.ts`, extracted `payroll-types/admin-staff-payroll.types.ts` (`rule75=[]`).
  3. **P1 PG enum casts, non-partial UQ duplicate check, BigInt safety, Swagger, RAG envelope, locales & docs:** added `::public.admin_staff_payrolls_status_enum` casts, checked soft-deleted rows in `hasDuplicatePayroll` + `driverError?.code` `23505->409`, verified exact `BigInt` minor-unit math (`net = gross + allowances - deductions - advance >= 0n`), added `, p.id DESC` tie-breaker, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on all 4 routes, envelope-preserving `GET /?format=rag`, populated EN/HI Roman Hinglish locales (`6` err / `4` msg keys, zero Devanagari), updated `contracts/required-core-contracts.json` (`0/7`), `AI_REPAIR_SCOPE.md`, docs trio (`feature.md`, `contract.md`, `forbidden.md`), and `admin-staff-payroll.spec.ts` (`5/5 PASS`).
- **Host / schema / environment follow-ups (outside Unit 34 writable scope):**
  - `src/core/event-registry.constants.ts`: register `ADMIN.STAFF_PAYROLL.{CREATED,DISBURSED}` (v1), durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
  - Schema drift note: applied migration `1796500000028` (untouched per Rule 24) uses `varchar` + partial UQ, whereas live PG uses PG enum + non-partial UQ (zero duplicate indexes on `admin_staff_payrolls` and `ledger_entries`).

## Post-34 Cross-Admin Deep Sweep & Cleanup Pass
- **Date:** 2026-12-20 (explicitly approved by user)
- **Full-scope compile (`tsconfig.admin-all.json`, 34 submodules / 541 non-test TS files):** `TSC_ALL_EXIT=0` (`strict: true`, `module: NodeNext`, 0 errors)
- **Regression tests (5 touched representative units):** `CLEANUP_UNIT_EXIT=0` (`39/39 PASS`, 5 suites, 0 skipped: `assets-register` `7/7`, `members-directory` `9/9`, `accounting-daily-settlement` `10/10`, `finance-payments` `7/7`, `lockers-matrix` `6/6`)
- **SQL parity audit:** `SQL_PARITY_EXIT=0` (`3/3 PASS`)
- **Deep sweep (`deep-sweep-admin.mjs` + `scan-admin-scope.mjs`):** `barrels=0`, `rawInternalServerError=0`, `outboxMissingSchemaVersion=0`, `ambiguousRevisionUpdateFrom=0`, `globalInvalidateAllSessions=0`, `xLibraryIdRequiredTrue=0`, `emptyLocaleFiles=0`, `missingHeadersNonSpec=0`, `tsAnyType=0`, `nonTransactionalCatchSwallow=0`, `controllerDirectRepoImport=0`, `rule75=0`, `badEnc=0`, `devanagari=0`, `rawStatus=0`, `silentCatches=0`, `siblingImports=0`, `relativeImports=0`, `localeMismatch=0`
- **Cross-admin fixes applied:**
  1. **Unit 21 (`members-directory`) barrel re-export removed:** deleted `export { AdminMembersDirectoryListQueryDto }` from `admin-members-directory.dto.ts` and updated `admin-members-directory-query.controller.ts` to import directly from `admin-members-directory-extra.dto.js`.
  2. **Unit 05 (`assets-register`) real `pg` `DATE` UTC day-shift bug fixed:** switched `formatPgDate` in `admin-assets-register.mapper.ts:25` from `getUTCFullYear()/getUTCMonth()/getUTCDate()` to local `getFullYear()/getMonth()/getDate()`.
  3. **12 write/policy repositories (Units 01, 02, 13–21) raw `InternalServerErrorException` replaced:** switched all 13 `new InternalServerErrorException(...)` throws to each module's own typed `*TransactionFailedException` and cleaned unused `@nestjs/common` imports.
  4. **18 query controllers (Units 01, 02, 05–11, 13–21) `?format=rag` envelope preservation standardized:** changed `map...ListToRag(res.data)` → `map...ListToRag(res)` (and wrapped `dashboard-overview` RAG returns in `{ ...res, format: 'rag', data: ... }`) so all 34 submodules preserve the canonical `ApiSuccess` envelope on `?format=rag` (FE confirmed `0` callers of `format=rag`).


## Final Deep-Audit Closure Pass (2026-12-20)
- **Scope:** `backend/src/backend-admin/` (`admin-core/` + 11 domains / 34 submodules) + `src/core/event-registry.constants.ts` + forward index migration `1796600000040-AdminCore-DropDuplicateIndexes.ts`
- **Fresh full-scope compile (`tsconfig.admin-full.json`, `strict: true`, `NodeNext`):** `TSC_FULL_EXIT=0` (0 errors)
- **Full unit test suite (`run-all-admin-tests.mjs`, `admin-core` + all 34 submodules):** `ALL_UNIT_EXIT=0` — **`35/35` spec suites, `210/210` tests PASS**, `0` fail, `0` cancelled, `0` skipped, `0` todo
- **Durable PG idempotency live test (`test-admin-idempotency-pg.mjs`, `BEGIN ... ROLLBACK`):** `IDEM_PG_EXIT=0` — `{"firstOk":true,"replayHeader":"IDEMPOTENCY_HIT","mismatch409":true,"failedReleasedAndRetried":true}`, `RESIDUAL_CHECK: {"match":true,"before":107,"after":107}`
- **Live PG duplicate index check (`check-admin-dup-indexes.mjs`):** `DUP_IDX_EXIT=0` — `DUPLICATE_ADMIN_INDEXES: []` (16 redundant lowercase `idx_adm_*` indexes dropped via `1796600000040-AdminCore-DropDuplicateIndexes.ts`, canonical `"IDX_..."` preserved)
- **Master runtime migrations test (`npm run test:master-migrations`):** `MASTER_MIG_TEST_EXIT=0` (`2/2 PASS`, `MASTER_RUNTIME_MIGRATIONS covers all 169 migrations with unique class names`)
- **SQL parity audit (`npm run test:sql-parity`):** `SQL_PARITY_EXIT=0` (`3/3 PASS`)
- **Full structural & rule audit (`audit-backend-admin-full.mjs`):** `AUDIT_EXIT=0` — `coreFileCount=18`, `coreTsCount=12`, `coreIssues.rule75=[]`, `coreIssues.ramMaps=["admin-core/admin-services/admin-i18n.service.ts"]` (read-only static locale loader), `coreIssues.{silentCatches,rawInternalErr,missingHeaders,relativeImports,barrels,tsAny,consoleLogs,badEnc,devanagari}=[]`, `domainCount=11`, `domainAudit=[]`, `subCount=34`, `subIssues.{missingFolders,missingDocsOrManifest,outOfBoundsRule0I,overBudgetContracts,offlineTestableFalse,nonUppercaseEvents,missingTestArtifacts,looseRootFiles,missingFeatureSectionsNote}=[]`, `missingFeatureSectionsCount=0`, `totalEmittedEvents=92`, `unregisteredEventsCount=0`, `eventRegistryExists=true`
- **Deep sweep (`deep-sweep-admin.mjs`, `scannedTsFiles=541`):** `SWEEP_EXIT=0` — `barrels=0`, `outboxMissingSchemaVersion=0`, `ambiguousRevisionUpdateFrom=0`, `globalInvalidateAllSessions=0`, `xLibraryIdRequiredTrue=0`, `emptyLocaleFiles=0`, `rawInternalServerError=0`, `missingHeadersNonSpec=0`, `tsAnyType=0`, `nonTransactionalCatchSwallow=0`, `controllerDirectRepoImport=0` (note: `ragDropsEnvelope=2` and `pgDateStringSlice=11` verified as false positives — controllers wrap `{ ...res, format: 'rag', data: ... }`, mappers guard `instanceof Date` with local getters, and `admin-assets-register-read.repository.ts:184` casts `::date::text` in SQL)
- **Out-of-scope protection (`git status -s -- 'BACKEND_RULE_CHECKLIST.md' '../frontend' 'src/backend-manager'`):** `GIT_CHECK_EXIT=0` (empty — zero changes)
- **Deep-audit fixes applied:**
  1. **`admin-core/` Rule 75 & durable PostgreSQL idempotency:** extracted `admin-navigation-shell.service.ts` (enum casts `abs.status::text`, `n.priority::text`, `, b.id ASC` / `, n.id DESC` tie-breakers), slimmed `admin-navigation-shell.controller.ts`, wired DI in `admin-core.module.ts`, updated `admin-navigation-shell.controller.spec.ts`, and upgraded `admin-idempotency.interceptor.ts` from RAM `Map` to durable `public.idempotency_keys` (`PENDING` -> `COMPLETED`, SHA-256 fingerprint `409`, `X-Cache: IDEMPOTENCY_HIT` replay, `DELETE ... 'PENDING'` on error, fail-closed `ServiceUnavailableException`).
  2. **10 non-Rule-50 event renames (Units 18, 19, 21):** normalized `LOCKER.*` -> `ADMIN.LOCKERS_MATRIX.*`, `MEMBER.BLACKLIST*` -> `ADMIN.MEMBERS_BLACKLIST.*`, `MEMBER.{CREATED,UPDATED,WAIVER_GRANTED,DELETED}` -> `ADMIN.MEMBERS_DIRECTORY.*` across constants, contracts, specs, and docs.
  3. **Host event registry (`src/core/event-registry.constants.ts`):** registered all 89 previously unregistered canonical admin events under `ADMIN_DOMAIN_EVENT_TYPES` (**92/92** registered, `unregisteredEventsCount=0`).
  4. **Forward migration `1796600000040-AdminCore-DropDuplicateIndexes.ts`:** registered in `master-runtime-migrations.registry.ts`, applied to local dev DB (`127.0.0.1:5432/library_os_master`), updated `master-runtime-migrations.test.mjs` (`168 -> 169`), verified `DUPLICATE_ADMIN_INDEXES: []`.
  5. **17 `*-backend-feature.md` expanded (Units 16–34):** source-derived YAML frontmatter + full 22 sections (`missingFeatureSectionsCount=0`).
- **Remaining non-module / host / package / product items (honestly open — NOT silently altered):**
  - Host `package.json`: lacks `bullmq`, `eslint`, SAST, SCA, `gitleaks`; `engines.node` specifies `>=22.16.0 <23` while local runtime is Node `v24.22.3`.
  - Host global exception filter (outside `backend-admin/`): `validationErrors`/`messageKey` forwarding.
  - Historical applied migrations (untouched per Rule 24): `varchar` / partial-UQ drift vs live PG enum / non-partial-UQ.
  - Open product decisions: `admin_expenses` formula (Units 03/11 include `PENDING_APPROVAL`), legacy direct write to `public.superadmin_users_directory_records` (Units 27 `settings-profile`, 33 `staff-directory`), and legacy `syncMissingLibraryManagers` read backfill in `GET /` (Unit 33 `staff-directory`).


## Approved Product Decisions Closure Pass (2026-12-20)
- **1. `admin_expenses` Formula (`status::text = 'APPROVED'` only):**
  - Updated all 8 expense aggregation SQL filters across Units 03 (`accounting-financial-reports`), 11 (`dashboard-overview`), and 12 (`dashboard-reports`) from `status::text <> 'REJECTED'` to `status::text = 'APPROVED'` (live DB had `1` `APPROVED` = `45000` vs `3` `PENDING_APPROVAL` = `535000`).
  - Verified live PG `BEGIN READ ONLY ... ROLLBACK` (`verify-product-decisions-pg.mjs`): **`finExpenseMinor: "45000"`, `overviewExpenseMinor: "45000"`, `reportsExpenseMinor: "45000"`** (`LIVE_VERIFY_EXIT=0`).
- **2. Decoupled `public.superadmin_users_directory_records` Legacy Direct Writes (Rule 0A.2):**
  - Unit 27 (`settings-profile`): removed direct `UPDATE public.superadmin_users_directory_records` from `updateUserPassword` (dropped unused `email` param); added `mustChangePassword: false` to `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` outbox payload.
  - Unit 33 (`staff-directory`): removed direct `UPDATE public.superadmin_users_directory_records` from `resetStaffPassword`; added `masterUserId` to `ADMIN.STAFF_DIRECTORY.PASSWORD_RESET` outbox payload.
  - Note: future Superadmin read-model sync should subscribe via outbox consumer (BullMQ relay worker host follow-up).
- **3. Removed Read-Path `syncMissingLibraryManagers` Backfill (Unit 33 `staff-directory`):**
  - Verified live PG had `MANAGERS_TOTAL: 6, MISSING: 0` before removal.
  - Deleted `syncMissingLibraryManagers` and its invocation inside `listStaff` (`GET /`); verified `listStaff` passes strictly inside `BEGIN READ ONLY` (`staffReadOnlyTotal: 4`).
- **Fresh verification:**
  - `TSC_FULL_EXIT=0` (`tsconfig.admin-full.json`, `strict`, `NodeNext`, 0 errors)
  - `ALL_UNIT_EXIT=0` (**`35/35` suites, `210/210` tests PASS**, `0` fail/cancelled/skipped/todo; regression assertions added in all 5 touched specs)
  - `SQL_PARITY_EXIT=0` (`3/3 PASS`)
  - `LIVE_VERIFY_EXIT=0` (live PG `BEGIN READ ONLY ... ROLLBACK` exact match)
  - `AUDIT_EXIT=0` (`subCount=34`, `totalEmittedEvents=92`, `unregisteredEventsCount=0`, `missingFeatureSectionsCount=0`)
  - Docs synced across Units 03, 11, 12, 27, and 33 (`AI_REPAIR_SCOPE.md`, `*-backend-contract.md`, `*-backend-feature.md`).
- **Still open (non-module / host / infra items only):** `bullmq`, `eslint`, SAST/SCA/`gitleaks`, `engines.node` mismatch (`>=22.16.0 <23` vs Node `v24.22.3`), host global exception filter forwarding (`validationErrors`/`messageKey`), historical applied migration drift (Rule 24 untouched), and wiring a Superadmin outbox consumer for `superadmin_users_directory_records` once BullMQ relay exists.
