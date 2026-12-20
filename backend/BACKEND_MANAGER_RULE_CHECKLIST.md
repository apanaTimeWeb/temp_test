# Backend Manager Rule Checklist Tracker

**Scope:** `backend/src/backend-manager/manager-modules/`
**Stack:** NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ
**Progress:** **`36/36 submodules finished.`** (Module-scoped Unit 01–36 + `manager-core` verified; `0` real `CURRENT_DATE` SQL hits across all 536 non-test TS files. NOT a whole-app production release certification.)
**Next Pending (Approval Required):** None — scope `backend/src/backend-manager/manager-modules/` ke sabhi **36/36** unique submodules aur `manager-core` verify ho chuke hain.

## Scope Inventory (Y = 36 Unique Submodules)
| Unit | Exact Path | Status |
|---|---|---|
| 01 | `backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement` | Kaam poora hua (module-scoped; `25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`; shared `manager-core` / host follow-ups noted) |
| 02 | `backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses` | Kaam poora hua (module-scoped; `25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`; shared `manager-core` / host follow-ups noted) |
| 03 | `backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report` | Kaam poora hua (module-scoped; re-opened & re-verified for Rule 124 tenant `businessDate`; `25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`) |
| 04 | `backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `10 ⚠️`, `2 —`; shared `manager-core` / host registry / schema drift follow-ups noted) |
| 05 | `backend/src/backend-manager/manager-modules/manager-assets/assets-register` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `9 ⚠️`, `2 —`; shared `manager-core` / host follow-ups noted) |
| 06 | `backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `9 ⚠️`, `2 —`; shared `manager-core` / host follow-ups noted) |
| 07 | `backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `10 ⚠️`, `2 —`; shared `manager-core` / host registry / schema drift follow-ups noted) |
| 08 | `backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`; shared `manager-core` / host follow-ups noted) |
| 09 | `backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner` | Kaam poora hua (module-scoped; `25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`; shared `manager-core` / host follow-ups noted) |
| 10 | `backend/src/backend-manager/manager-modules/manager-communication/communication-complaints` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; shared `manager-core` / host follow-ups noted) |
| 11 | `backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center` | Kaam poora hua (module-scoped; `22 ✅`, `0 ❌`, `9 ⚠️`, `4 —`; shared `manager-core` / host follow-ups noted) |
| 12 | `backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; shared `manager-core` / host follow-ups noted) |
| 13 | `backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; shared `manager-core` / host follow-ups noted) |
| 14 | `backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`; shared `manager-core` / host follow-ups noted) |
| 15 | `backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`; shared `manager-core` / host follow-ups noted) |
| 16 | `backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; shared `manager-core` / host / `ADR-001` follow-ups noted) |
| 17 | `backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; shared `manager-core` / host follow-ups noted) |
| 18 | `backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`; `ADR-001` live PG drift & shared follow-ups noted) |
| 19 | `backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`; `ADR-001` live PG drift & shared follow-ups noted) |
| 20 | `backend/src/backend-manager/manager-modules/manager-finance/finance-renewals` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 21 | `backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 22 | `backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 23 | `backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `6 ⚠️`, `6 —`; `ADR-001` & shared follow-ups noted) |
| 24 | `backend/src/backend-manager/manager-modules/manager-lockers/lockers-management` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `8 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 25 | `backend/src/backend-manager/manager-modules/manager-members/members-alumni` | Kaam poora hua (module-scoped; `22 ✅`, `0 ❌`, `8 ⚠️`, `5 —`; `ADR-001` & shared follow-ups noted) |
| 26 | `backend/src/backend-manager/manager-modules/manager-members/members-directory` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 27 | `backend/src/backend-manager/manager-modules/manager-members/members-enquiries` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `7 ⚠️`, `5 —`; `ADR-001` & shared follow-ups noted) |
| 28 | `backend/src/backend-manager/manager-modules/manager-members/members-group-admission` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 29 | `backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 30 | `backend/src/backend-manager/manager-modules/manager-members/members-new-admission` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 31 | `backend/src/backend-manager/manager-modules/manager-members/members-referral-bonus` | Kaam poora hua (module-scoped; `25 ✅`, `0 ❌`, `7 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 32 | `backend/src/backend-manager/manager-modules/manager-seats/seats-history` | Kaam poora hua (module-scoped; `19 ✅`, `0 ❌`, `5 ⚠️`, `11 —`; `ADR-001` & shared follow-ups noted) |
| 33 | `backend/src/backend-manager/manager-modules/manager-seats/seats-matrix` | Kaam poora hua (module-scoped; `25 ✅`, `0 ❌`, `7 ⚠️`, `3 —`; `ADR-001` & shared follow-ups noted) |
| 34 | `backend/src/backend-manager/manager-modules/manager-settings/settings-branch-info` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 35 | `backend/src/backend-manager/manager-modules/manager-settings/settings-help-support` | Kaam poora hua (module-scoped; `24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`; `ADR-001` & shared follow-ups noted) |
| 36 | `backend/src/backend-manager/manager-modules/manager-settings/settings-security` | Kaam poora hua (module-scoped; `23 ✅`, `0 ❌`, `7 ⚠️`, `5 —`; `ADR-001` & shared follow-ups noted) |

## Unit 01 (`backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit01.json`)
- **Unit tests:** `10/10 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibImp=0`, `rule75=[]` (`base.repository.ts=194L`, `repository.ts=172L`, `service.ts=284L`), `errMatch=True`, `msgMatch=True`
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Fixed PG enum mismatch crash on `listSettlements` (`PENDING/SUBMITTED/SETTLED/VARIANCE` aliases safely mapped to real `admin_daily_settlements_status_enum`: `PENDING_APPROVAL`, `APPROVED`, `DISCREPANCY_FLAGGED`).
  2. Fixed `getKpis` (`'PAID', 'COMPLETED'` replacing ghost `'SUCCESS'`; real `PENDING_APPROVAL`/`DISCREPANCY_FLAGGED`/`APPROVED` counts; `SUM(...)::bigint::text` preventing `int32` overflow; tenant business timezone default date; `branchId` UUID validation).
  3. Fixed P0 actor/branch spoofing in `ManagerAccountingDailySettlementCommandController.settleShift` (verified JWT `actorId`/`branchId` NEVER overridden by `dto.managerId`/`dto.branchId`; `403` on branch conflict; `branchBelongsToLibrary` check `404` for library-scoped admins).
  4. Blocked overwriting already-`APPROVED` settlements (`409 ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED`), added explicit `::public.admin_daily_settlements_status_enum` casts, `BigInt` minor-unit math, and PG `23505 -> 409` / `22P02 -> 400` mapping.
  5. Added atomic `public.audit_logs` + `public.outbox_events` persistence (`ACCOUNTING.DAILY_SETTLEMENT.CREATED` / `DISCREPANCY_FLAGGED`, already registered in `src/core/event-registry.constants.ts`) via `manager-accounting-daily-settlement-audit.helper.ts`.
  6. Fixed `exportCsv` (multi-page bounded up to 1000 rows instead of silent 20-row page-1 cap + RFC 4180 formula-injection neutralization).
  7. Fixed `PaginationMeta` (`buildPaginationMeta` so `total=0 -> totalPages=0`), deterministic `, id DESC` tie-breaker, calendar-date validation (`2026-02-31` rejected), HTML/control-char sanitization, `bankDepositSlipUrl` XSS regex guard, `?format=rag` on all 3 GET endpoints (+ `managerId`/`libraryId` PII stripping).
  8. Populated EN/HI Roman Hinglish locales (`1:1` parity), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7` budget), `AI_REPAIR_SCOPE.md`, and refreshed docs trio (`feature.md` 22 sections, `forbidden.md`, `contract.md`).
  9. Expanded behavioral unit tests (`10/10 PASS`) and added live read-only PG integration test (`1/1 PASS`).
- **Host / shared follow-ups (outside Unit 01 writable scope):**
  - `P0-OWN` (cross-role write): `manager` writes to `public.admin_daily_settlements` (single authoritative entity/migration owner is `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`). No competing entity/DDL migration created.
  - `manager-core/manager-interceptors/manager-idempotency.interceptor.ts`: inline `CREATE TABLE IF NOT EXISTS` (`Rule 24`), RAM `Map`/`inFlight Set`, `length < 8` instead of UUIDv4, missing `X-Cache: IDEMPOTENCY_HIT`.
  - `manager-core/manager-guards/manager-jwt-auth.guard.ts`: `header.alg`, `iss`, and `aud` checks missing.
  - Host `outbox_events` relay worker for manager events & CI scanners (`eslint`/SAST/SCA/`gitleaks`) not installed in `backend/package.json`.
  - Product/contract notes: `admin_expenses` keeps `status::text <> 'REJECTED'` (pending petty cash decision documented in `ADR-001`); FE `SETTLEMENT_STATUS_VALUES` read-only drift (`PENDING/SUBMITTED/SETTLED/VARIANCE`); `fromDate`/`toDate` not in frozen contract.

## Unit 02 (`backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit02.json`)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibImp=0`, `rule75=[]` (`read.repository.ts=153L`, `repository.ts=114L`, `service.ts=287L`, `dto.ts=135L`), `errMatch=True`, `msgMatch=True`, 0 Unit 02 hits in `platform-wet-source-audit.mjs`
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Replaced `amount_minor::double precision` float casts with `amount_minor::text` + `parseSafeMinorInt()` (`BigInt` overflow guard, Rules `73`/`109`).
  2. Fixed PG enum crashes: mapped legacy FE aliases `PAID`/`SETTLED -> APPROVED` via `status::text = ANY($N::text[])`, normalized lowercase `mode` (`cash|upi|card|bank`) via `@IsEnum(ManagerExpensePaymentMode)`, added explicit `::public.admin_expenses_mode_enum` and `::public.admin_expenses_status_enum` casts.
  3. Aligned DTO `@MaxLength` with live PG widths (`category_name <= 80`, `description <= 255`) preventing `22001` 500 errors, plus HTML/control-char sanitization & `receiptUrl` XSS regex (`http(s)://` or `/...`).
  4. Added tenant/branch/category isolation (`branchBelongsToLibrary`, `categoryBelongsToLibrary`, JWT `branchId` priority in `getBranchContext`, `403` on conflicting `branchId`, `branch_id` predicate in `softDeleteExpense`).
  5. Replaced hardcoded `requested_by = 'Manager'` with verified JWT `actorId` and `Date.now()` voucher with collision-resistant `EXP-YYYYMMDD-XXXXXX` (`randomBytes(3)`).
  6. Added canonical `PaginationMeta` (`buildPaginationMeta`, `total=0 -> totalPages=0`), deterministic `, id DESC` tie-breaker, bounded multi-page formula-safe CSV export (`1000` rows), tenant business timezone date default, `?format=rag` on all 3 GET routes (+ `libraryId` stripping).
  7. Added atomic `public.audit_logs` + registered `public.outbox_events` (`ACCOUNTING.EXPENSE.CREATED` / `DELETED`), structured Rule 64 exceptions (`+ 403/409`), EN/HI Roman Hinglish locales (`1:1`), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`8/8`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 02 writable scope):**
  - `P0-OWN` (cross-role write): writes `public.admin_expenses` (owner: `backend-admin/admin-modules/admin-accounting/accounting-expenses`). No competing entity/DDL created.
  - `ADR-001`: FE `MANAGER_EXPENSES_LIMITS` still says `CATEGORY_NAME_MAX: 100` / `DESCRIPTION_MAX: 500` (read-only FE gap vs live PG `80`/`255`); blocking deletion of `APPROVED` expenses requires product decision (aligned with `admin` owner repo).
  - `manager-core`: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, key length, missing `X-Cache`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 03 (`backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit03.json`)
- **Unit tests:** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibImp=0`, `rule75=[]` (`read.repository.ts=123L`, `repository.ts=110L`, `audit.helper.ts=100L`, `service.ts=226L <= 300L`), `sqlCurrentDateHits=0` across all 36 submodules
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Key fixes applied (incl. re-open fix 2026-12-21):**
  1. **Re-open Fix (`Rule 124` Tenant Timezone):** Added `resolveSeatGapBusinessDate()` (`public.libraries.timezone`, fallback `Asia/Kolkata`); replaced PG server UTC `CURRENT_DATE` in `UPDATE public.admin_seats` (`last_maintenance_date`) with `$5::date` AND replaced `new Date().toISOString().slice(0, 10)` in `exportCsv` filename with tenant `businessDate`.
  2. Closed cross-branch member join leak (`LEFT JOIN public.admin_members ... AND m.branch_id = sh.branch_id`).
  2. Blocked toggling `OCCUPIED` / `EXPIRING` seats (`409 ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED`), added `FOR UPDATE` + branch scoping on both `admin_shifts` & `admin_seats`, explicit `::public.admin_seats_status_enum` cast, and `revision = revision + 1`.
  3. Replaced floating-point `Number` revenue math with `BigInt` + `parseSafeMinorBigInt()` overflow guard.
  4. Added canonical `PaginationMeta` (`buildPaginationMeta`, `total=0 -> totalPages=0`) + deterministic tie-breakers (`sh.id ASC` / `id DESC`) on `getReport` & `listMatchingLeads`.
  5. Fixed `exportCsv` (bounded multi-page up to `1000` rows instead of silent 50-row cap + RFC 4180 formula-injection neutralization).
  6. Added atomic `public.audit_logs` + registered `public.outbox_events` (`ADMIN.SEATS_MATRIX.SHIFT_UPDATED` / `STATUS_UPDATED`), `?format=rag` on all 3 GET routes (+ `phone`/`libraryId` PII stripping), `@IsEnum(ManagerSeatGapStatus)` DTO normalization, structured Rule 64 exceptions (`+ 403/409`), EN/HI Roman Hinglish locales (`1:1`), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`7/7`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 03 writable scope):**
  - `P0-OWN` (cross-role write): toggles `admin_shifts` & `admin_seats` (owners: `backend-admin`). No competing entity/DDL created.
  - `ADR-001`: `GET /matching-leads` returns lead `phone` for FE parity (stripped from `?format=rag`).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 04 (`backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit04.json`)
- **Unit tests:** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibHits=0`, `anyHits=0`, `tsIgn=0`, `floatCast=0`, `rule75=[]` (`module=17L`, `queryCtrl=96L`, `cmdCtrl=100L`, `service=263L`, `readRepo=139L`, `repo=190L`, `auditHelper=75L`, `entity=54L`, `dto=93L`, `mapper=58L`, `ragMapper=57L`), `errKeysMatch=True` (8 keys), `msgKeysMatch=True` (6 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT04_HITS=2` (host registry missing `manager_asset_maintenance_logs`)
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `10 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Fixed PG enum crashes: `createLog` writes `'UNDER_REPAIR'::public.admin_assets_status_enum` (replaced invalid `'UNDER_MAINTENANCE'`), `updateStatus('COMPLETED')` writes `'OPERATIONAL'::public.admin_assets_status_enum` (replaced invalid `'WORKING'`), legacy `'OPEN'` mapped to `'PENDING'` via `MANAGER_ASSET_MAINTENANCE_STATUS_MAP`.
  2. Aligned DTO width (`issue <= 255`) with live PG `manager_asset_maintenance_logs.issue` and `admin_expenses.description`; sliced auto-expense `description` to `255` and **`vendor_name` to `120`** (caught during live PG `information_schema` verification — live `admin_expenses.vendor_name` is `varchar(120)` vs `manager_asset_maintenance_logs.vendor_name varchar(160)`).
  3. Removed float casts (`cost_minor::text` + `parseSafeMinorInt` via `BigInt`), enforced JWT `actorId`/`branchId` priority (`403` on branch conflict, `branch_id` predicates on all queries/writes/deletes), blocked maintenance on `RETIRED`/`DISPOSED` assets (`409 ASSET_TERMINAL`), blocked mutating `COMPLETED` tickets (`409 ALREADY_COMPLETED`).
  4. Fixed auto-expense insert with explicit `::public.admin_expenses_mode_enum` / `::public.admin_expenses_status_enum` casts, `randomBytes(3)` voucher, and verified JWT `actorId`.
  5. Added concern-split `read.repository.ts` + `audit.helper.ts` (`audit_logs` + registered `outbox_events`: `ASSETS.REGISTER.UPDATED`, `ACCOUNTING.EXPENSE.CREATED`), `PaginationMeta` (`total=0 -> totalPages=0`), deterministic tie-breakers, bounded formula-safe CSV (`1000` rows), tenant business timezone date, `?format=rag` on all 3 GET routes (+ `libraryId` strip), EN/HI Roman Hinglish locales (`1:1`), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`7/7`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 04 writable scope):**
  - `P0-OWN` / `18` / `33`: `public.manager_asset_maintenance_logs` is absent from host `backend/database-architecture/data-architecture-registry.json` (`WET_UNIT04_HITS=2`: `MIGRATION_OWNER_MISMATCH`, `UNREGISTERED_OR_MISPLACED_ENTITY`); cross-role writes touch `admin_assets` and `admin_expenses` (owners: `backend-admin`). Applied migration `1796600000001` declares `varchar(32)` + `revision` while live PG has `manager_asset_maintenance_logs_status_enum` + no `revision` column (left untouched per no-rewrite rule; runtime SQL avoids `revision` on `manager_asset_maintenance_logs`).
  - `09`: FE `MANAGER_MAINTENANCE_LIMITS.ISSUE_MAX` (500) vs live PG `varchar(255)` drift documented in `ADR-001`.
  - `19`: Live PG migration row verified applied (`ROWS: 0`); fresh disposable-DB migration chain run deferred (existing user DB untouched).
  - `manager-core`: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, key length, missing `X-Cache`, skips `DELETE`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 05 (`backend/src/backend-manager/manager-modules/manager-assets/assets-register`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit05.json`)
- **Unit tests:** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibHits=0`, `anyHits=0`, `tsIgn=0`, `floatCast=0`, `rule75=[]` (`module=17L`, `queryCtrl=79L`, `cmdCtrl=101L`, `service=241L`, `readRepo=140L`, `repo=164L`, `auditHelper=72L`, `dto=136L`, `mapper=59L`, `ragMapper=57L`), `errKeysMatch=True` (6 keys), `msgKeysMatch=True` (5 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT05_HITS=0`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `9 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Fixed P0 PG enum crash on `createAsset`: replaced invalid `'WORKING'` with `'OPERATIONAL'::public.admin_assets_status_enum` and explicit `'NONE'::public.admin_assets_amc_status_enum`; added `MANAGER_ASSET_REGISTER_STATUS_MAP` mapping FE legacy aliases (`WORKING`, `MAINTENANCE`, `UNDER_MAINTENANCE`, `NEEDS_REPAIR`, `RETIRED`, `DISPOSED`) with explicit `::public.admin_assets_status_enum` cast on `updateAsset` and `status::text` filter on `listAssets`.
  2. Aligned DTO widths to live PG (`name <= 120`, `category <= 64`, `locationWithinBranch <= 120`), added HTML/control-char sanitization, status uppercase normalization, and real calendar-date validation (`assertValidDate` for `purchaseDate`).
  3. Removed `purchase_cost_minor::double precision` and `current_book_value_minor::double precision` float casts (`::text` + `parseSafeMinorInt` via `BigInt`).
  4. Enforced verified JWT `actorId`/`branchId` priority on both controllers (`403` on branch spoof/conflict, `branchBelongsToLibrary` check `404` on `createAsset`, `branch_id` predicates on all reads/updates/soft-deletes).
  5. Added `FOR UPDATE`, `revision = revision + 1` on update/soft-delete, `randomBytes(4)` asset code (`AST-XXXXXXXX`), PG `23505 -> 409` / `22P02/22001/23503 -> 400` mapping, `PaginationMeta` (`total=0 -> totalPages=0`), deterministic `, id DESC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), tenant business timezone default `purchaseDate`, and `?format=rag` envelope on both `GET` routes (+ `libraryId` PII strip).
  6. Added concern-split `read.repository.ts` + `audit.helper.ts` (`audit_logs` + registered `outbox_events`: `ASSETS.REGISTER.CREATED`, `ASSETS.REGISTER.UPDATED`, `ASSETS.REGISTER.DELETED` replacing unregistered `manager.assets.register.*`).
  7. Populated EN/HI Roman Hinglish locales (`1:1`), `contracts/core-contracts.stub.ts`, `required-core-contracts.json` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, replaced regex-only tests with behavioral unit suite (`7/7`), and added live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 05 writable scope):**
  - `P0-OWN`: cross-role writes to `public.admin_assets` (owner: `backend-admin/admin-modules/admin-assets`); `0` duplicate DDL/entities created.
  - `09`: FE `MANAGER_ASSETS_REGISTER_LIMITS` still says `NAME_MAX: 150`, `CATEGORY_MAX: 100`, `LOCATION_MAX: 150` (read-only FE drift vs live PG `120`/`64`/`120`, documented in `ADR-001`).
  - `19`: live PG migration `AdminAssetsRegisterCreateTable1796500000003` applied (`ROWS: 2`); fresh disposable-DB migration chain deferred (user DB untouched).
  - `manager-core`: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, UUIDv4, `X-Cache`, `DELETE`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 06 (`backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit06.json`)
- **Unit tests:** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `rawStatus=0`, `sibHits=1` (JSDoc comment only; 0 imports), `anyHits=0`, `tsIgn=0`, `curDate=0`, `rule75=[]` (`module=17L`, `queryCtrl=79L`, `cmdCtrl=102L`, `service=226L`, `readRepo=126L`, `repo=149L`, `auditHelper=74L`, `dto=64L`, `mapper=44L`, `ragMapper=59L`), `errKeysMatch=True` (6 keys), `msgKeysMatch=True` (5 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT06_HITS=0`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `9 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Closed RAG PII leak: `manager-attendance-absentee-report-rag.mapper.ts` now strips `parentPhone`, `parent_phone`, `parentEmail`, `parent_email`, `libraryId`, `library_id` (+ `?format=rag` envelope on both `GET` routes).
  2. Fixed PG enum casts & ghost labels: explicit `::public.manager_member_attendances_status_enum` casts on `notifyParent`/`setExcusedLeave` writes, replaced ghost `'CHECKED_IN'`/`'CHECKED_OUT'` with live enum labels `('PRESENT', 'LATE')`, replaced `CURRENT_DATE` with `resolveTenantBusinessDate()` (`libraries.timezone`).
  3. Enforced JWT `actorId`/`branchId` scope (`403` on branch conflict), added `sh.branch_id = m.branch_id` and `a.branch_id = m.branch_id` predicates, replaced 4 correlated subqueries with one branch-scoped `LEFT JOIN LATERAL (... ORDER BY attendance_date DESC, id DESC LIMIT 1)`, added `FOR UPDATE` locking on `admin_members`.
  4. Added `PaginationMeta` (`total=0 -> totalPages=0`), `, m.id ASC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), bounded batch `sendAlerts` (`100` rows), HTML/control-char DTO sanitization, PG `23505`/`22P02`/`22001`/`23503` mapping, and `audit_logs` + registered `outbox_events` (`COMMUNICATION.NOTIFICATION.DISPATCHED` replacing unregistered `manager.attendance.absentee.parent_notified`).
  5. Concern-split 284L repo into `read.repository.ts` (`126L`), `repository.ts` (`149L`), and `audit.helper.ts` (`74L`). Populated EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`6/6`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 06 writable scope):**
  - `P0-OWN`: writes to sibling-owned table `public.manager_member_attendances` (owner: `attendance-daily`); 0 sibling code imports, 0 duplicate DDL.
  - `09` / `ADR-001` & `ADR-002`: notification delivery belongs to host relay worker; `parentPhone`/`parentEmail` kept in JSON for FE parity (stripped from `?format=rag`).
  - `19`: live PG `manager_member_attendances` has `ATT_ROWS: 3`; fresh disposable-DB migration chain deferred.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 07 (`backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit07.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `badEnc=0`, `dev=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `rule75=[]` (`module=17L`, `queryCtrl=79L`, `cmdCtrl=84L`, `service=210L`, `readRepo=150L`, `repo=133L`, `auditHelper=48L`, `entity=78L`, `dto=135L`, `mapper=53L`, `ragMapper=57L`), `errKeysMatch=True` (6 keys), `msgKeysMatch=True` (4 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT07_HITS=2` (host registry missing `manager_member_attendances`)
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `10 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Fixed P0 PG enum crashes: mapped legacy statuses (`ON_LEAVE -> EXCUSED`, `CHECKED_IN -> PRESENT`, `CHECKED_OUT -> PRESENT` + clears overstay, `OVERSTAY -> PRESENT` + `is_overstay=true`) and check-in methods (`QR`/`QR_SCAN -> QR_SCANNER`) with explicit `::public.manager_member_attendances_status_enum` and `::public.manager_member_attendances_check_in_method_enum` casts; fixed query filters for `OVERSTAY`, `NOT_MARKED`, `ON_LEAVE`, `CHECKED_IN`, `CHECKED_OUT`.
  2. Fixed `consecutive_absent_days` double-increment bug on same-day unexcused `ABSENT` re-marks.
  3. Aligned DTO `leaveReason <= 255` with live PG `varchar(255)`, added HTML/control-char strip, enum normalization, and calendar-date validation (`assertValidDate`).
  4. Enforced JWT `actorId`/`branchId` scope (`403` on branch conflict), added `branch_id = m.branch_id` predicates on all joins (`a`, `sh`, `s`) and `UPDATE`/`FOR UPDATE`, and replaced UTC/local `new Date()` with `resolveTenantBusinessClock()` (`libraries.timezone`).
  5. Concern-split 269L repo into `read.repository.ts` (`150L`), `repository.ts` (`133L`), and `audit.helper.ts` (`48L`). Added `PaginationMeta` (`total=0 -> totalPages=0`), `, m.id ASC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), redacted `audit_logs` (no unregistered outbox event emitted), `?format=rag` envelope on both `GET` routes (+ `libraryId` PII strip), EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio, behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 07 writable scope):**
  - `P0-OWN` / `18` / `33`: `public.manager_member_attendances` absent from host `data-architecture-registry.json` (`WET_UNIT07_HITS=2`); applied migration `1796600000020` declares `varchar(32)`+`revision` vs live PG enums + no `revision` (`ATT_ROWS: 3`, left untouched).
  - `09` / `ADR-002`: read-only FE `LEAVE_REASON_MAX: 500` vs live PG `varchar(255)`.
  - `27`: `manager.attendance.daily.*` not yet registered in `src/core/event-registry.constants.ts`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 08 (`backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit08.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=11`, `badEnc=0`, `dev=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `rule75=[]` (`module=15L`, `ctrl=82L`, `service=171L`, `repo=122L`, `mapper=115L`, `ragMapper=60L`, `dto=44L`), `errKeysMatch=True` (5 keys), `msgKeysMatch=True` (2 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT08_HITS=0`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`)
- **Key fixes applied:**
  1. Fixed P0 calendar bug: `mapMonthlyDayStatus()` previously fell through PG enum `'EXCUSED'` to `'present'`; now maps `'EXCUSED'` and `'ON_LEAVE'` -> `'holiday'`.
  2. Strict `HH:mm` regex in `computeStudyHours()` (`'—'` and invalid times safely return `0`).
  3. Replaced UTC/server-local month/weekday logic with `resolveTenantBusinessMonth()` (`libraries.timezone`) and `Date.UTC(...)`.
  4. Enforced JWT `branchId` scope (`403` on conflict), added `sh.branch_id = m.branch_id`, `s.branch_id = m.branch_id`, and `branch_id` filter on `manager_member_attendances` batch query.
  5. Added `PaginationMeta` (`total=0 -> totalPages=0`), `, m.id ASC` / `, id ASC` tie-breakers, bounded multi-page formula-safe CSV (`1000` rows), `?format=rag` envelope on both `GET` routes (+ `libraryId` PII strip), HTML/control-char DTO sanitize, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`5/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 08 writable scope):**
  - `manager-core`: `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 09 (`backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit09.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `curDate=0`, `rule75=[]` (`module=16L`, `queryCtrl=59L`, `cmdCtrl=79L`, `service=152L`, `baseRepo=87L`, `repo=193L`, `auditHelper=46L`, `dto=56L`, `mapper=62L`, `ragMapper=57L`), `errKeysMatch=True` (6 keys), `msgKeysMatch=True` (3 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT09_HITS=0`
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Key fixes applied:**
  1. Fixed `listRecentScans` `action` derivation (was `r.status === 'CHECKED_OUT'`, which never exists in live PG enum `PRESENT/ABSENT/LATE/EXCUSED` -> now derives from `out_time`), added `PaginationMeta` (`total=0 -> totalPages=0`) and `, a.id DESC` tie-breaker.
  2. Replaced `CURRENT_DATE`, UTC `toISOString()`, and server-local `getHours()` with `resolveTenantBusinessClock()` (`libraries.timezone` date + `HH24:MI` + `businessMinutes`), fixing timezone-wrong 30-min early-shift checks while preserving `[EARLY_SHIFT]|...` 409 contract format.
  3. Enforced JWT `actorId`/`branchId` scope (`403` on branch conflict), added `branch_id` predicates on all joins (`m`, `sh`, `s`) and `FOR UPDATE OF m` (avoiding PG `0A000` outer-join lock error), plus explicit `::public.manager_member_attendances_status_enum` and `::public.manager_member_attendances_check_in_method_enum` casts on all writes.
  4. Extracted `qr-scanner.mapper.ts` (`62L`) and `qr-scanner-audit.helper.ts` (`46L`), bringing `233L` repo down to `193L` (<= Rule 75 `200L`). Added redacted `audit_logs` (incl. `overrideApplied`), removed unregistered `manager.attendance.qr.*` outbox emissions, stripped `libraryId` in `?format=rag` envelope, sanitized DTO `smartId`, populated EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`6/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 09 writable scope):**
  - `P0-OWN`: writes to sibling-owned `public.manager_member_attendances` (owner: `attendance-daily`); 0 sibling code imports, 0 duplicate DDL.
  - `27`: `manager.attendance.qr.*` not yet registered in `src/core/event-registry.constants.ts`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 10 (`backend/src/backend-manager/manager-modules/manager-communication/communication-complaints`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit10.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `badEnc=0`, `dev=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `rule75=[]` (`module=17L`, `queryCtrl=78L`, `cmdCtrl=84L`, `service=177L`, `readRepo=155L`, `repo=165L`, `auditHelper=73L`, `dto=125L`, `mapper=23L`, `ragMapper=57L`), `errKeysMatch=True` (6 keys), `msgKeysMatch=True` (4 keys), `FEATURE_MD_SECTIONS=22`, `WET_UNIT10_HITS=0`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. Fixed P0 PG enum crashes: mapped `'NORMAL' -> 'MEDIUM'` (`::public.admin_complaints_priority_enum`), mapped `'ESCALATED'` filter to `c.is_escalated_to_hq = true` and update to `'IN_PROGRESS'::public.admin_complaints_status_enum` + `is_escalated_to_hq = true`.
  2. Aligned `subject <= 160` with live PG `varchar(160)` (was `200`), added `priority` enum validation, and HTML/control-char sanitization.
  3. Closed anonymous privacy leaks: masked `c.member_id` as `NULL` (alongside `studentName='Anonymous'`, `smartId=null`, `studentPhone=null`) when `anonymous=true`, and omitted `memberId`/`studentPhone` from `audit_logs` and `outbox_events`.
  4. Enforced JWT `actorId`/`branchId` scope (`403` on branch/member conflict, `branchBelongsToLibrary` `404`), replaced hardcoded `resolved_by = 'Manager'` with verified JWT `actorId`, replaced UTC `toISOString()` with `resolveTenantBusinessDate()` (`libraries.timezone`), added `branch_id` predicates on all joins, `FOR UPDATE`, and `revision = revision + 1`.
  5. Concern-split 225L repo into `read.repository.ts` (`155L`), `repository.ts` (`165L`), and `audit.helper.ts` (`73L`). Added `PaginationMeta`, `, c.id DESC` tie-breaker, atomic `audit_logs` + registered `outbox_events` (`COMMUNICATION.COMPLAINT.SUBMITTED` / `STATUS_UPDATED`), `?format=rag` envelope on both `GET` routes (+ `studentPhone`/`libraryId` PII strip), EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 10 writable scope):**
  - `P0-OWN`: cross-role write to `public.admin_complaints` (owner: `backend-admin/admin-modules/admin-communication`); 0 duplicate DDL/entities.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 11 (`backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit11.json`)
- **Unit tests:** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `tsFiles=21`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `noHeader=[]`, `over200=['manager-communication-notification-center.service.ts:208']`, `localeErrParity=true` (`6` keys), `localeMsgParity=true` (`7` keys), `FEATURE_MD_SECTIONS=22`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `9 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. Enforced verified JWT `actorId`/`actorBranchId`/`actorRole`/`requestId` extraction on both Query and Command controllers across all 7 routes (`403` on cross-branch access/mutation + `branchBelongsToLibrary` check on `branches`).
  2. Added explicit `::public.admin_notifications_priority_enum` cast on `sendNotification`, `FOR UPDATE` locking (`lockOwnedNotification`), `revision = revision + 1` on `markRead`/`clearAll`/`dismissNotification`, `affectedCount` on `clearAll`, and pure `toDomain()` mapping parity across all notification endpoints (preserving FE `'Delivered'` status contract).
  3. Added `COUNT(*)` + canonical `PaginationMeta` (`buildPaginationMeta`) and deterministic tie-breakers (`created_at DESC, id DESC`, `m.name ASC, m.id ASC`, `t.updated_at DESC, t.id DESC`).
  4. Added atomic `public.audit_logs` (`resource_id::text`) + registered `public.outbox_events` (`COMMUNICATION.NOTIFICATION.CREATED`, `READ`, `ALL_READ`, `DISMISSED`).
  5. Concern-split repository into `read.repository.ts`, `audit.helper.ts`, and write `repository.ts`, plus `guard.helper.ts` (`service.ts=208L`, all other source files `<200L`). Populated `notification-center-types/` and sanitized DTOs (HTML/control-char strip, `@IsUUID()`, live PG widths).
  6. Fixed `?format=rag` on all 3 GET routes to return envelope-wrapped projections and strip PII (`recipient`, `title`, `name`, `phone`, `email`, `memberCode`, `libraryId`). Populated EN/HI Roman Hinglish locales (`1:1`, 0 Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`6/6`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 11 writable scope):**
  - `P0-OWN` / `18`: `admin_whatsapp_templates` absent from host `database-architecture/data-architecture-registry.json`; cross-role write to `public.admin_notifications` (owner: `backend-admin`).
  - `09`: `admin_notifications` lacks a provider `delivery_status` column (FE expects `'Delivered'`, preserved for compatibility).
  - `28`: `manager-communication-notification-center.service.ts` is `208L` (>200 soft ceiling, <250 hard ceiling).
  - `manager-core`: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, non-UUID key check, `X-Cache`, skips `DELETE`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 12 (`backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit12.json`)
- **Unit tests:** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `tsFiles=21`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `over200=[]`, `noHeader=[]`, `localeErrParity=true` (`6` keys), `localeMsgParity=true` (`3` keys), `FEATURE_MD_SECTIONS=22`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. Enforced verified JWT `actorId`/`actorBranchId`/`actorRole`/`requestId` across all 3 routes (`403` on cross-branch access/resend + `branchBelongsToLibrary` check + `m.branch_id = w.branch_id` join predicate).
  2. Mapped status aliases (`PENDING -> QUEUED`, `ERROR -> FAILED`), validated allowlist in DTO + service, added explicit `::public.admin_whatsapp_logs_status_enum` casts on filter and `INSERT`.
  3. Added `FOR UPDATE` source lock, redacted `public.audit_logs` (`recipientPhoneMasked`, no body), and registered `public.outbox_events` (`COMMUNICATION.WHATSAPP_LOG.DISPATCHED`) on `POST /:id/resend`.
  4. Added `COUNT(*)` + canonical `PaginationMeta` (`buildPaginationMeta`) and deterministic `ORDER BY w.created_at DESC, w.id DESC` tie-breaker.
  5. Fixed `exportCsv` with bounded multi-page fetching (up to `1000` rows), spreadsheet formula neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`), and tenant business date filename (`public.libraries.timezone`).
  6. Fixed `?format=rag` envelope wrapping on `GET /` and scrubbed PII (`recipientPhone`, `studentName`, `student`, `name`, `title`, `messageContent`, `message`, `phone`, `email`, `libraryId`). Concern-split repo/service helpers (`over200=[]`), populated `whatsapp-logs-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`6/6`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 12 writable scope):**
  - `P0-OWN` / `18`: `admin_whatsapp_logs` absent from host `database-architecture/data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 13 (`backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit13.json`)
- **Unit tests:** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `tsFiles=21`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `over200=[]`, `noHeader=[]`, `localeErrParity=true` (`6` keys), `localeMsgParity=true` (`4` keys), `FEATURE_MD_SECTIONS=22`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. Fixed command controller rate-limit tier from `MANAGER_COMMUNICATION_READ` to `MANAGER_COMMUNICATION_WRITE` on `PATCH /:id` and `POST /:id/test`.
  2. Enforced verified JWT `actorId`/`actorBranchId`/`actorRole`/`requestId` across all 4 routes (`403` on cross-branch `POST /:id/test` + `branchBelongsToLibrary` check on `public.branches`).
  3. Added explicit PG enum casts (`::public.admin_whatsapp_templates_dispatch_mode_enum` on update, `::public.admin_whatsapp_logs_status_enum` on test-log insert), `FOR UPDATE` locking + `revision = revision + 1` on `updateTemplate`.
  4. Added redacted `public.audit_logs` (`recipientPhoneMasked`, no body) + registered `public.outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`, `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`).
  5. Added `COUNT(*)` + canonical `PaginationMeta` (`buildPaginationMeta`), `ORDER BY title ASC, id ASC` tie-breaker, envelope-wrapped `?format=rag` on BOTH GET routes (stripping `studentName`, `renderedPreview`, `phone`, `email`, `libraryId`), DTO sanitization preserving `{{variable}}` placeholders, concern-split helpers (`over200=[]`), `whatsapp-templates-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`6/6`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 13 writable scope):**
  - `P0-OWN` / `18`: `POST /:id/test` writes to sibling-owned table `public.admin_whatsapp_logs`; `admin_whatsapp_templates` & `admin_whatsapp_logs` absent from host `database-architecture/data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 14 (`backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit14.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=12`, `tsFiles=18`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `floatCast=0`, `curDate=0`, `over200=[]`, `noHeader=[]`, `localeErrParity=true` (`4` keys), `localeMsgParity=true` (`1` key), `FEATURE_MD_SECTIONS=22`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`)
- **Key fixes applied:**
  1. Replaced `::double precision` monetary float casts on `cash_minor`/`digital_minor` with `::bigint::text` + `parseSafeMinorInt()` (`BigInt` overflow guard).
  2. Fixed ghost PG enum filters: attendance `('PRESENT', 'LATE')` (was `'CHECKED_IN'`, `'CHECKED_OUT'`, `'OVERSTAY'`), seats `('OCCUPIED', 'EXPIRING')` (was `'ALLOCATED'`), complaints `(status::text IN ('OPEN', 'IN_PROGRESS') OR is_escalated_to_hq = true) AND status::text <> 'RESOLVED'` (was `'ESCALATED'`), plus explicit `::public.admin_payments_mode_enum` and `::public.admin_daily_settlements_status_enum` casts.
  3. Replaced all 5 `CURRENT_DATE` SQL calls and server UTC/local `new Date()` range math with tenant business date (`public.libraries.timezone`) + `Date.UTC` + real calendar-date & `startDate <= endDate` validation.
  4. Enforced verified JWT actor/branch extraction across all 5 GET routes (`403` on branch conflict + `branchBelongsToLibrary` check), branch-scoped birthday joins (`s.branch_id = m.branch_id`, `sh.branch_id = m.branch_id`), deterministic `, id` tie-breakers, and null-safe `member_code ?? 'PENDING'` / `phone ?? 'N/A'` FE Zod compatibility.
  5. Fixed `?format=rag` envelope wrapping on ALL 5 GET routes and implemented recursive PII scrubbing (`phone`, `name`, `smartId`, `libraryId`, etc.) inside nested `recentAdmissions`, `recentEnquiries`, and `birthdays`. Split 262L repo into `counts.repository.ts` and `repository.ts` (`over200=[]`), populated `overview-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`5/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 14 writable scope):**
  - `P0-OWN` / `18`: `manager_member_attendances` & `manager_asset_maintenance_logs` absent from host `data-architecture-registry.json` (previously noted in Units 04/07).
  - `manager-core`: `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 21 (`backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit21.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `partialDeductedSql=0`, `moneyIntCastHits=0` (only `COUNT(*)::int` and `LIMIT/OFFSET::int`), `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`4` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **P0 Ghost `'PARTIAL_DEDUCTED'` enum crash fixed (`ADR-001`):** `public.admin_security_deposits_status_enum` only has `HELD`, `REFUNDED`, `FORFEITED`. Removed `'PARTIAL_DEDUCTED'` from SQL/DTO/constants; partial deductions stay `HELD` with updated `deduction_amount_minor`.
  2. Aligned refund `mode` with live PG (`CASH`, `UPI`, `CARD`, `BANK`; `BANK_TRANSFER->BANK`, rejected `CHEQUE`), `reason <= 255` + HTML/control-char sanitize.
  3. Replaced minor-unit `::int` casts with `::bigint::text` + `BigInt` helpers (`parseSafeDepositMinor`, `depositMinorToSafeNumber`).
  4. Enforced verified JWT actor/branch extraction (`403` cross-branch across read, CSV, deduct, refund), `branchBelongsToLibrary`, tenant `businessDate` (`libraries.timezone`), `buildPaginationMeta` (`total=0 -> totalPages=0`), `, d.id DESC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), envelope-wrapped PII-stripped `?format=rag`.
  5. Added `FOR UPDATE`, `revision = revision + 1`, JWT `processed_by` on `admin_refunds`, atomic redacted `public.audit_logs` (`$1..$10`), and registered `FINANCE.SECURITY_DEPOSIT.SETTLED` & `FINANCE.REFUND.CREATED` outbox events.
  6. Split into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), added `security-deposits-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio (`ADR-001`), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 21 writable scope):**
  - `P0-OWN` / `18`: `admin_security_deposits`, `admin_refunds`, `admin_members` absent from host `data-architecture-registry.json` (`audit_logs` & `outbox_events` present).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 16 (`backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit16.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `tsFiles=21`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `floatCast=0`, `curDate=0`, `availBug=0`, `over200=[]`, `noHeader=[]`, `localeErrParity=true` (`6` keys), `localeMsgParity=true` (`4` keys), `FEATURE_MD_SECTIONS=22`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. Fixed P0 live PG enum crash in `suspendMember`: replaced invalid `admin_seats.status = 'AVAILABLE'` with `'FREE'::public.admin_seats_status_enum` and added `'RELEASED'::public.manager_seat_allocation_history_status_enum` + `revision = revision + 1`.
  2. Replaced `::double precision` monetary float casts on `due_fee_minor` with `::bigint::text` + `parseSafeDueMinor()` (`BigInt`).
  3. Replaced unregistered event strings with registered `FINANCE.AUTO_SUSPEND.EXECUTED` & `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`, forwarded sanitized `dto.reason` (previously silently dropped!) into `public.audit_logs` & `outbox_events`, and recorded previous `dueFeeMinorText` on `reinstateMember`.
  4. Enforced verified JWT actor/branch extraction across all 4 routes (`403` on cross-branch access/action + `FOR UPDATE` on both suspend & reinstate + `branchBelongsToLibrary` + branch-scoped joins `s`, `sh`, `p`).
  5. Replaced all `CURRENT_DATE` SQL calls and UTC `new Date()` with tenant business date (`public.libraries.timezone`), added `COUNT(*)` + `PaginationMeta` + `, id` tie-breakers, bounded multi-page formula-safe CSV (`1000` rows), envelope-wrapped PII-stripped `?format=rag`, concern-split repo/service helpers (`over200=[]`), `auto-suspend-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared / product follow-ups (outside Unit 16 writable scope):**
  - `23` (`ADR-001`): `reinstateMember` resets `fee_status = 'PAID'` & `due_fee_minor = 0` per existing contract (now audited via `old_value.dueFeeMinorText`); product decision needed for formal ledger waiver/reversal.
  - `P0-OWN` / `18`: `admin_auto_suspend_rules` & `manager_seat_allocation_history` absent from host `data-architecture-registry.json`; cross-role writes to `admin_members`/`admin_seats`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 17 (`backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit17.json`)
- **Unit tests:** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `currentDateHits=0`, `intCastHits=0`, `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`5` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. Aligned payment mode enum with live PG `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`); normalized `BANK_TRANSFER -> BANK` and rejected invalid `CHEQUE`.
  2. Aligned DTO widths with live PG (`code<=40`, `txnId<=120`, `receivedBy<=120`, `remark<=255`), added HTML/control-char sanitization and `@IsUUID()`.
  3. Replaced `::int` minor-unit casts and float math with `::bigint::text` + `BigInt` helpers (`computeCouponDiscountMinor`, `computeCouponCreditMinor`, safe-integer overflow check).
  4. Replaced `CURRENT_DATE` / server clock with tenant timezone business date (`public.libraries.timezone`) for coupon expiry and `RCP-YYYYMMDD-XXXXXX` (`randomBytes(3)`).
  5. Enforced verified JWT actor/branch extraction (`403` on cross-branch lookup/plan/coupon/collect), branch-scoped joins (`s`, `st`) and `manager_member_subscriptions` update (`ORDER BY created_at DESC, id DESC LIMIT 1`), explicit PG enum casts, `admin_members.revision + 1`, `COUNT(*)` + `PaginationMeta`, `, m.id ASC` tie-breaker, JWT `actorId` prioritized for `received_by`, atomic `audit_logs` (`$1..$10`) + registered `FINANCE.PAYMENT.CREATED` outbox event.
  6. Split into `audit.helper.ts`, `coupon.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), envelope-wrapped PII-stripped `?format=rag`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio, behavioral unit tests (`6/6`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 17 writable scope):**
  - `P0-OWN` / `18`: `admin_payments`, `admin_coupons`, `manager_member_subscriptions`, `admin_members` absent from host `data-architecture-registry.json`; cross-role writes to `admin_payments`/`admin_members`/`admin_coupons`/`manager_member_subscriptions`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 18 (`backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit18.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `intCastHits=0`, `over200=[]`, `noHeader=[]`, `partialSql=1` (JSDoc comment only; 0 SQL writes of `'PARTIAL'`), `errParity=true` (`6` keys), `msgParity=true` (`4` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. Fixed P0 live PG enum crash (`22P02`): `public.manager_fines_status_enum` only has `PENDING`, `PAID`, `WAIVED`, `OVERDUE` (no `'PARTIAL'`). Partial waive/collect now preserves existing live status (`PENDING`/`OVERDUE`) with explicit `::public.manager_fines_status_enum` cast instead of crashing with `'PARTIAL'`.
  2. Aligned payment mode enum with live PG `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`); normalized `BANK_TRANSFER -> BANK` and rejected invalid `CHEQUE`.
  3. Aligned DTO widths with live PG (`reason<=255`, `txnId<=120`, `receivedBy<=120`, `remark<=255`), added HTML/control-char sanitization and status allowlist validation.
  4. Replaced `::int` minor-unit casts and float math with `::bigint::text` + `BigInt` helpers (`parseSafeFineMinor`, `fineMinorToSafeNumber`).
  5. Enforced verified JWT actor/branch extraction (`403` on cross-branch list/detail/waive/collect), branch-scoped joins (`m`, `p`), `p.deleted_at IS NULL`, `COUNT(*)` + `PaginationMeta`, `, f.id DESC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows, tenant business date filename), JWT `actorId` prioritized for `received_by`, `RCP-FINE-YYYYMMDD-XXXXXX` (`randomBytes(3)`), atomic `audit_logs` (`$1..$10`), registered `FINANCE.PAYMENT.CREATED` outbox event on collect (removed unregistered `manager.finance.fines.*` events).
  6. Split into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), populated `fines-payments-types/`, envelope-wrapped PII-stripped `?format=rag`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio (`ADR-001` drift note), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 18 writable scope):**
  - `16` / `18` (`ADR-001`): applied migration `1796600000021` declares `varchar(32)`+`PARTIAL`+`revision` vs live PG enum (`PENDING/PAID/WAIVED/OVERDUE`)+no `revision`; `manager_fines`, `admin_payments`, `admin_members` absent from host `data-architecture-registry.json`.
  - `27`: no registered `FINANCE.FINE.WAIVED` event in `src/core/event-registry.constants.ts` (waive writes `audit_logs` only); host outbox relay worker pending.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 19 (`backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit19.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `currentDateHits=1` (JSDoc comment only; 0 SQL `CURRENT_DATE`), `intCastHits=0`, `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`6` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. Removed unregistered `manager.finance.payment_promises.*` events; emitted registered `FINANCE.PAYMENT.CREATED` on `markPaid` only and wrote atomic redacted `public.audit_logs` (`$1..$10`) on `createPromise`, `updatePromise`, and `markPaid`.
  2. Replaced all `CURRENT_DATE` / UTC `new Date()` / `Date.now()` logic with `resolveTenantBusinessDate()` (`public.libraries.timezone`) and `randomBytes(3)` receipt suffix (`RCP-PTP-YYYYMMDD-XXXXXX`).
  3. Replaced `::int` minor-unit casts with `::bigint::text` + `BigInt` helpers (`parseSafePtpMinor`, `ptpMinorToSafeNumber`); added explicit live PG enum casts (`::public.manager_payment_promises_status_enum`, `::public.admin_payments_mode_enum`, `::public.admin_payments_status_enum`, `::public.admin_members_fee_status_enum`) and `admin_members.revision + 1`.
  4. Enforced verified JWT actor/branch extraction (`403` on cross-branch list/candidates/export/create/update/mark-paid), branch-scoped joins (`m.branch_id = p.branch_id`, `s.branch_id = m.branch_id`), JWT `actorId` for `admin_payments.received_by`, state guard blocking `FULFILLED`/`BROKEN` updates (`409`), and replaced raw NestJS `ConflictException` with typed `ManagerFinancePaymentPromisesConflictException`.
  5. Fixed `buildPaginationMeta` (`total=0 -> totalPages=0`), added `, p.id ASC` / `, m.id ASC` tie-breakers, bounded multi-page formula-safe CSV export (`1000` rows), strict calendar-date validation (`assertValidPtpDate`), HTML/control-char DTO sanitize, envelope-wrapped PII-stripped `?format=rag`.
  6. Split 315L repository and 216L service into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), populated `payment-promises-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio (`ADR-001` drift note), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 19 writable scope):**
  - `16` / `18` (`ADR-001`): applied migration `1796600000022` declares `varchar(32)`+`>=0`+`revision` vs live PG enum (`PENDING/OVERDUE/FULFILLED/BROKEN`)+`>0`+no `revision`; `manager_payment_promises` & `admin_members` absent from host `data-architecture-registry.json`.
  - `27`: no registered `FINANCE.PAYMENT_PROMISE.*` events in `src/core/event-registry.constants.ts` (create/update write `audit_logs` only); host outbox relay worker pending.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 20 (`backend/src/backend-manager/manager-modules/manager-finance/finance-renewals`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit20.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `currentDateHits=1` (JSDoc only; 0 SQL), `intCastHits=0`, `releasedSql=1` (JSDoc only; 0 SQL), `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`6` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **P0 Ghost `'RELEASED'` enum crash fixed (`ADR-001`):** `public.admin_members_status_enum` only has `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING`. Replaced read comparison with `m.seat_id IS NULL` and `releaseSeat`/`autoReleaseSeats` updates with `'EXPIRED'::public.admin_members_status_enum` + `'FREE'::public.admin_seats_status_enum` + `revision = revision + 1`.
  2. Aligned `paymentMode` with live PG `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`; `BANK_TRANSFER->BANK`, rejected `CHEQUE`), `filter` allowlist, and `admin_notifications.title` width (`<=160`).
  3. Replaced `::int` minor-unit casts with `::bigint::text` + `BigInt` helpers; replaced `CURRENT_DATE`/UTC `new Date()`/`Date.now()` with `resolveTenantBusinessDate()` (`libraries.timezone`), UTC date-add, and `randomBytes(3)` receipt suffix.
  4. Enforced verified JWT actor/branch extraction (`403` cross-branch across all 6 routes; `autoReleaseSeats` branch-scoped), branch-scoped joins (`sh`, `s`, `pay`), `buildPaginationMeta` (`total=0 -> totalPages=0`), `, m.id ASC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), envelope-wrapped PII-stripped `?format=rag`.
  5. Replaced unregistered `manager.finance.renewals.*` events with registered `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `FINANCE.PAYMENT.CREATED`, and `COMMUNICATION.NOTIFICATION.CREATED` + atomic redacted `public.audit_logs` (`$1..$10`).
  6. Split into `audit.helper.ts`, `seat.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), populated `renewals-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio (`ADR-001`), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 20 writable scope):**
  - `P0-OWN` / `18`: `admin_members`, `admin_membership_plans`, `admin_seats`, `admin_payments`, `admin_notifications`, `manager_member_subscriptions` absent from host `data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 15 (`backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit15.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, all 9 SQL builders executed inside `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `tsFiles=20`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `floatDiv=0`, `over200=[]`, `noHeader=[]`, `localeErrParity=true` (`4` keys), `localeMsgParity=true` (`1` key), `FEATURE_MD_SECTIONS=22`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `5 ⚠️`, `6 —`)
- **Key fixes applied:**
  1. Fixed ghost PG enums across SQL builders: attendance `('PRESENT', 'LATE')` (was `'CHECKED_IN'`, `'CHECKED_OUT'`, `'OVERSTAY'`), lockers `status::text = 'OCCUPIED'` (was `'ALLOTTED'`, `'EXPIRING'`), maintenance `l.status::text AS status` & priority `'PENDING'` (was `'OPEN'`).
  2. Replaced floating-point `Number(row.monthly_price_minor) / 100` with `BigInt` integer rounding (`minorToMajorRounded`) with safe-integer guard.
  3. Replaced server UTC/local `new Date()` range logic and maintenance fallback date with tenant business date (`public.libraries.timezone`) + `Date.UTC` + real calendar-date & `startDate <= endDate` validation.
  4. Enforced verified JWT actor/branch extraction (`403` on branch conflict + `branchBelongsToLibrary`), added `a.branch_id = l.branch_id` to maintenance asset join, added deterministic `, id` tie-breakers, clamped percentages `0..100` and `lockerOccupied <= lockerTotal`, and null-safe `member_code ?? 'PENDING'`.
  5. Fixed `?format=rag` envelope wrapping and added recursive PII scrubbing stripping `smartId` and student `name` inside `absenteeRows` & `absenteesChartData` while preserving shift/category names. Cleaned `base.repository.ts`, populated `reports-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`5/7`), `AI_REPAIR_SCOPE.md`, refreshed 22-section docs trio, behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 15 writable scope):**
  - `P0-OWN` / `18`: `manager_member_attendances` & `manager_asset_maintenance_logs` absent from host `data-architecture-registry.json` (previously noted in Units 04/07).
  - `manager-core`: `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 21 (`backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit21.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `partialDeductedSql=0`, `moneyIntCastHits=0` (only `COUNT(*)::int` and `LIMIT/OFFSET::int`), `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`4` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **P0 Ghost `'PARTIAL_DEDUCTED'` enum crash fixed (`ADR-001`):** `public.admin_security_deposits_status_enum` only has `HELD`, `REFUNDED`, `FORFEITED`. Removed `'PARTIAL_DEDUCTED'` from SQL/DTO/constants; partial deductions stay `HELD` with updated `deduction_amount_minor`.
  2. Aligned refund `mode` with live PG (`CASH`, `UPI`, `CARD`, `BANK`; `BANK_TRANSFER->BANK`, rejected `CHEQUE`), `reason <= 255` + HTML/control-char sanitize.
  3. Replaced minor-unit `::int` casts with `::bigint::text` + `BigInt` helpers (`parseSafeDepositMinor`, `depositMinorToSafeNumber`).
  4. Enforced verified JWT actor/branch extraction (`403` cross-branch across read, CSV, deduct, refund), `branchBelongsToLibrary`, tenant `businessDate` (`libraries.timezone`), `buildPaginationMeta` (`total=0 -> totalPages=0`), `, d.id DESC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows), envelope-wrapped PII-stripped `?format=rag`.
  5. Added `FOR UPDATE`, `revision = revision + 1`, JWT `processed_by` on `admin_refunds`, atomic redacted `public.audit_logs` (`$1..$10`), and registered `FINANCE.SECURITY_DEPOSIT.SETTLED` & `FINANCE.REFUND.CREATED` outbox events.
  6. Split into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), added `security-deposits-types/`, EN/HI Roman Hinglish locales (`1:1`), `contracts/*` (`7/7`), `AI_REPAIR_SCOPE.md`, 22-section docs trio (`ADR-001`), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 21 writable scope):**
  - `P0-OWN` / `18`: `admin_security_deposits`, `admin_refunds`, `admin_members` absent from host `data-architecture-registry.json` (`audit_logs` & `outbox_events` present).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 22 (`backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit22.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `moneyIntCast=0`, `over200=[]` (`repoLines=193`, `auditLines=136`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`6` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **Live PG Schema Drift Handled (`ADR-001`):** Applied migration `1796600000023` declares `status varchar(32)` + `revision integer`, whereas live PG `public.manager_member_subscriptions` has `status manager_member_subscriptions_status_enum` (`ACTIVE|EXPIRED|SUSPENDED|CANCELLED`) and NO `revision` column. Added explicit enum casts and avoided missing `revision` updates on `manager_member_subscriptions` (kept `revision = revision + 1` on `admin_members`).
  2. **Cross-Branch Isolation (`403`):** Added `branch_id = sub.branch_id` to `m`, `sh`, and upgrade `admin_shifts` lookup; enforced `resolveScopedSubBranch`, `branchBelongsToLibrary`, and `403` cross-branch across all 6 endpoints.
  3. **Payment Modes, `BigInt`, UTC Month-End & Tenant Date:** Aligned modes (`CASH|UPI|CARD|BANK`; `BANK_TRANSFER->BANK`, rejected `CHEQUE`), `addCalendarMonthsUtc` (Jan 31 + 1m -> Feb 28/29), `::bigint::text` + `BigInt` helpers, tenant `businessDate` (`libraries.timezone`), and `randomBytes(3)` receipt suffix.
  4. **Lifecycle, Audit & Outbox:** Honored `cancel` `reason`, blocked repeat `CANCELLED` (`409`) and renew/upgrade on `CANCELLED` (`409`), set JWT `received_by` on `admin_payments`, added atomic redacted `public.audit_logs` (`$1..$10`), and replaced unregistered `manager.finance.subscriptions.cancelled` with registered `SUBSCRIPTIONS.SUBSCRIPTION.{CANCELLED,RENEWED,UPDATED}` & `FINANCE.PAYMENT.CREATED`.
  5. **Structure, Contracts & Tests:** Split into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), added `subscriptions-types/`, `buildPaginationMeta`, bounded formula-safe CSV (`1000` rows), envelope RAG PII strip, 1:1 EN/HI Roman Hinglish locales (`6` error + `6` message keys), `contracts/*` (`7/7`), 6/6 `contract.md`, 22-section `feature.md` (`ADR-001`), behavioral unit tests (`5/5`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 22 writable scope):**
  - `P0-OWN` / `18`: `manager_member_subscriptions`, `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_shifts` absent from `backend/database-architecture/data-architecture-registry.json`; applied migration `1796600000023` drifted from live PG (`ADR-001`).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 23 (`backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit23.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=13`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `over200=[]`, `noHeader=[]`, `errParity=true` (`5` keys), `msgParity=true` (`3` keys), `featureSections=22`, `contractsCount=6`, `offlineTestable=true`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `6 ⚠️`, `6 —`)
- **Key fixes applied:**
  1. **Cross-Branch Isolation (`403`):** Added verified JWT actor extraction, `resolveScopedTrustBranch`, `branchBelongsToLibrary`, `m.branch_id = t.branch_id`, `sh.branch_id = t.branch_id`, and `403` cross-branch denial across all 3 GET routes (`GET /`, `GET /export-csv`, `GET /:smartId`).
  2. **Live PG Badge Enum & Drift (`ADR-001`):** Applied migration `1796600000024` declares `badge varchar(32)` + `revision integer`, whereas live PG `public.manager_member_trust_scores` has `badge manager_member_trust_scores_badge_enum` (`RELIABLE|MODERATE|LOW`) and NO `revision` column. Added explicit `::public.manager_member_trust_scores_badge_enum` cast and badge DTO allowlist; applied migration NOT rewritten.
  3. **Input Sanitization, Pagination, CSV & Tenant Date:** HTML/control-char strip on `shift`/`search`/`smartId`, `shift<=80`, `buildPaginationMeta` (`totalPages=0`), `, t.id DESC` tie-breaker, bounded multi-page formula-safe CSV (`1000` rows) with tenant `businessDate` (`libraries.timezone`), envelope RAG stripping `email`/`phone`/`name`/`studentName`/`smartId`/`libraryId`/secrets.
  4. **Locales, Contracts, Exceptions & Tests:** Dotted `MANAGER.TRUST_SCORES.*` keys + `ForbiddenException` (`403`), EN/HI Roman Hinglish `1:1` (`5` error + `3` message keys), `contracts/*` (`6/7`, `offlineTestable: true`), 22-section `feature.md` (`ADR-001`), behavioral unit tests (`4/4`), and live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 23 writable scope):**
  - `P0-OWN` / `18`: `manager_member_trust_scores`, `admin_members`, `admin_shifts` absent from `backend/database-architecture/data-architecture-registry.json`; applied migration `1796600000024` drifted from live PG (`ADR-001`).
  - `manager-core`: `manager-jwt-auth.guard.ts`, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 24 (`backend/src/backend-manager/manager-modules/manager-lockers/lockers-management`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit24.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `unpaidSql=0`, `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`6` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `8 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **P0 Ghost `'UNPAID'` Fine Status Crash Fixed (`ADR-001`):** Live PG `public.manager_fines_status_enum` only has `PENDING`, `PAID`, `WAIVED`, `OVERDUE`. Fixed `reportLostKey()` insert to `'PENDING'::public.manager_fines_status_enum` (or `'PAID'` when deducted from deposit) and removed SQL string interpolation (`vacateNow`).
  2. **Security Deposit Deduction Hardening:** Added `FOR UPDATE`, `branch_id`, `BigInt` cap check (`fine <= deposit`), `409` if no `HELD` deposit, `FORFEITED` transition when fully exhausted, `revision = revision + 1`, and `FINANCE.SECURITY_DEPOSIT.SETTLED` event.
  3. **Cross-Branch Isolation (`403`) & Actor Authority:** Added verified JWT actor extraction, `branchBelongsToLibrary`, branch-scoped joins (`m`, `s`, `sh`), JWT `allotted_by_staff_id`/`allotted_by_manager`, `403` cross-branch across all 6 endpoints, `409` release on already-free locker, and `revision = revision + 1` on `admin_lockers` & `admin_members`.
  4. **Enums, `BigInt`, Tenant Date, Pagination & RAG:** Live PG `admin_lockers_status_enum` casts, rejected ghost `'ALLOTTED'`, calendar-date guard (`2026-02-31` rejected), `BigInt` minor-unit helpers, tenant `businessDate`, `buildPaginationMeta` (`totalPages=0`), `, l.id ASC` tie-breaker, envelope RAG stripping `student`/`smartId`/`email`/`phone`/`libraryId`/secrets.
  5. **Audit, Outbox, Locales, Contracts & Tests:** Atomic redacted `public.audit_logs` (`$1..$10`), replaced 3 unregistered events with registered `ADMIN.LOCKERS_MATRIX.{CREATED,UPDATED}` & `FINANCE.SECURITY_DEPOSIT.SETTLED`, dotted Rule 64 exceptions + `403`, EN/HI Roman Hinglish `1:1` (`6` error + `6` message keys), `contracts/*` (`7/7`), 6/6 `contract.md`, 22-section `feature.md`, behavioral unit tests (`4/4`), live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 24 writable scope):**
  - `P0-OWN` / `18`: `admin_lockers`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_security_deposits`, `manager_fines`, `admin_branch_settings` absent from `backend/database-architecture/data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 25 (`backend/src/backend-manager/manager-modules/manager-members/members-alumni`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit25.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `floatDiv=0` (1 regex hit was pure `BigInt` `(big + 50n) / 100n`), `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`4` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `8 ⚠️`, `5 —`)
- **Key fixes applied:**
  1. **Live PG Schema Drift Handled (`ADR-001`):** Applied migration `1796600000025` declares `current_status`/`deposit_settlement_status` as `varchar(32)` + `revision integer`, whereas live PG `public.manager_alumni_records` uses enum types and has NO `revision` column. Added explicit enum casts and omitted fake `revision` update on `manager_alumni_records`; applied migration NOT rewritten.
  2. **Cross-Branch Isolation (`403`) & Duplicate Guard (`409`):** Enforced verified JWT actor extraction, `branchBelongsToLibrary`, `branch_id` across all joins (`m`, `s`, `d`) and mutations (`admin_seats`, `admin_lockers`, `admin_security_deposits`, `admin_members`, `manager_seat_allocation_history`), `403` cross-branch across all 4 routes, and `409` duplicate member archival.
  3. **`BigInt`, Net Deposit, Calendar Date & Widths:** Replaced float `Number(...)/100` with `BigInt` `(big + 50n) / 100n`, subtracted `deduction_amount_minor` via `GREATEST(...)`, added calendar-date guard (`2026-02-30` rejected), aligned `designation<=160`, HTML/control-char sanitize.
  4. **Locks, `revision + 1`, Audit, Outbox & Structure:** Added `FOR UPDATE`, `revision + 1` on `admin_members`/`admin_seats`/`admin_lockers`/`admin_security_deposits`, atomic redacted `public.audit_logs` (`$1..$10`), replaced unregistered `manager.members.alumni.recorded` with registered `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`. Split into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts` (`over200=[]`), EN/HI Roman Hinglish `1:1` (`6` error + `4` message keys), `contracts/*` (`7/7`), 4/4 `contract.md`, 22-section `feature.md`, behavioral tests (`4/4`), live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 25 writable scope):**
  - `P0-OWN` / `18`: `manager_alumni_records`, `admin_members`, `admin_seats`, `admin_lockers`, `admin_security_deposits`, `manager_seat_allocation_history` absent from `backend/database-architecture/data-architecture-registry.json`; applied migration `1796600000025` drifted from live PG (`ADR-001`).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 26 (`backend/src/backend-manager/manager-modules/manager-members/members-directory`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit26.json`)
- **Unit tests:** `3/3 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `moneyIntCast=0`, `over200=[]`, `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`7` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **P0 Ghost `'ON_LEAVE'` Read Filter Crash Fixed (`ADR-001`):** `public.admin_members_status_enum` only has `ACTIVE|EXPIRED|SUSPENDED|BLOCKED|PENDING`. Mapped `'ON_LEAVE' -> 'SUSPENDED'` across both reads and writes with explicit enum cast.
  2. **Cross-Branch Isolation (`403`) & Occupied-Seat Guard (`409`):** Added verified JWT actor extraction, `branchBelongsToLibrary`, `branch_id` on all joins (`s`, `sh`, `lk`, `ref`), branch-scoped profile ref lookups (`shift`, `seat`, `locker`), target seat `FOR UPDATE` + `409` occupied check, and `403` cross-branch across all 7 endpoints.
  3. **`BigInt`, Widths, Calendar Dates, Tenant Date & CSV:** Replaced `price_minor::int` with `::bigint::text` + `parseSafeDirectoryMinor`, aligned `department<=80`, `phone<=32`, `email<=254`, added calendar-date guards (`dob`, `expiryDate`, `leftDate`), `resolveTenantBusinessDate()` CSV filename, bounded multi-page formula-safe CSV (`1000` rows), `buildPaginationMeta` (`totalPages=0`), `, m.id DESC` / `, id ASC` tie-breakers.
  4. **Locks, `revision + 1`, Audit, Outbox & Structure:** Live PG enum casts, `revision + 1` on `admin_members`/`admin_seats`/`admin_lockers`/`admin_security_deposits` (NO fake `revision` on `manager_alumni_records`), atomic redacted `audit_logs` (`$1..$10`), registered events `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`, complete envelope RAG PII strip. Split `repository.ts` (`489L`) & `service.ts` (`235L`) into `<=200L` files (`nonTestTs=16`, `over200=[]`), EN/HI Roman Hinglish `1:1` (`6` error + `7` message keys), `contracts/*` (`7/7`), 7/7 `contract.md`, 22-section `feature.md`, behavioral tests (`3/3`), live read-only PG test (`1/1`).
- **Host / shared follow-ups (outside Unit 26 writable scope):**
  - `P0-OWN` / `18`: 8 business tables absent from `backend/database-architecture/data-architecture-registry.json`; `manager_alumni_records` live PG drift (`ADR-001`).
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 27 (`backend/src/backend-manager/manager-modules/manager-members/members-enquiries`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit27.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`base.repository.ts=185L`, `repository.ts=188L`, `service.ts=170L`), `noHeader=[]`, `errParity=true` (`5` keys), `msgParity=true` (`7` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `7 ⚠️`, `5 —`)
- **Key fixes applied:**
  1. **Cross-Branch Isolation (`403`) Across All 8 Routes:** Added verified JWT actor extraction, `branchBelongsToLibrary`, `branch_id` filter on follow-ups query, `getBranchContext` honoring JWT `actorBranchId`, and `403` cross-branch guards on `list`, `detail`, `create`, `addFollowUp`, `updateStatus`, `bulk-delete`, and `DELETE /:id`.
  2. **Live PG Schema Parity, `revision + 1`, Tenant Date & Calendar Guard:** Verified `public.admin_enquiries` (`status: varchar(32)`, `revision: int4`) and `public.admin_enquiry_follow_ups` (`revision: int4`, no PG enum types). Added `revision = revision + 1` on status flip and soft-deletes, `resolveTenantBusinessDate()` from `public.libraries.timezone` on `createEnquiry`, strict calendar-date guard on `follow_up.date`, `buildPaginationMeta` (`totalPages=0` when empty), and `, id DESC` tie-breakers.
  3. **Atomic `audit_logs`, Registered Outbox Events & PII-Free RAG:** Added `audit.helper.ts` inserting redacted `public.audit_logs` (`$1..$10`) on all 4 write paths and emitting registered `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`, `MEMBER.ENQUIRY.STATUS_UPDATED` (`event-registry.constants.ts:234-236`); no unregistered delete event invented. RAG mapper preserves canonical envelope and strips `name`, `phone`, `email`, `notes`, `libraryId`, and secrets.
  4. **Structure, DTOs, Locales, Contracts, Docs & Tests:** Added `types.ts`, `guard.helper.ts`, `ForbiddenException`, dotted `MANAGER.ENQUIRIES.*` keys, HTML/control-char sanitize, non-v4-locked `IsUUID()` / `ParseUUIDPipe()`, EN/HI Roman Hinglish `1:1` (`5` error + `7` message keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `8/8` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`5/5`), live PG read-only test (`1/1`). Trimmed `base.repository.ts` (`204 -> 185` lines) so `over200=[]`.
- **Host / shared follow-ups (outside Unit 27 writable scope):**
  - `ADR-001` / `02` / `18`: `admin_enquiries`, `admin_enquiry_follow_ups`, `admin_branch_settings` marked `false` in read-only `backend/database-architecture/data-architecture-registry.json`; no `MEMBER.ENQUIRY.DELETED` event registered in `event-registry.constants.ts`.
  - `manager-core`: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, key length, skips `DELETE`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 28 (`backend/src/backend-manager/manager-modules/manager-members/members-group-admission`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit28.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=19`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`repository.ts=183L`, `service.ts=166L`, `mid.repository.ts=118L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`5` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **Live PG Schema Drift & Enum Casts (`ADR-001`):** Applied migration `1796600000026` uses `varchar(32)` + `revision integer`, whereas live PG `manager_admission_groups.status` uses `manager_admission_groups_status_enum` and has NO `revision` (same for `manager_seat_allocation_history` & `manager_member_subscriptions`). Added explicit PG enum casts across all 10 enum columns, fixed `paymentMode` DTO enum (`CASH|UPI|CARD|BANK`), and bumped `revision + 1` only on `admin_seats` & `admin_lockers`. Applied migration NOT rewritten.
  2. **Cross-Branch Isolation (`403`), Active Shift/Plan & Locker Locking (`409`):** Added verified JWT actor extraction, `branchBelongsToLibrary`, branch-scoped shift subqueries & member list, `403` cross-branch across all 5 routes, active plan & active branch shift checks (`404`), `FOR UPDATE` locking on both `admin_seats` & `admin_lockers`, duplicate seat/locker/phone guards (`409`), and `admin_lockers` `OCCUPIED` update + `allotted_member_id` + `revision + 1`.
  3. **`BigInt` Split, Tenant Date, Audit & Registered Outbox:** Replaced `price_minor::int` with `::bigint::text` + `parseSafeGroupMinor`, split `amountPaidMinor` via `BigInt` (`share + remainder` to member 0), used `resolveTenantBusinessDate()` + UTC `addUtcDaysIso`, replaced `Date.now()` receipt with `RCP-GRP-YYYYMMDD-XXXXXX`, added atomic redacted `audit_logs` (`$1..$10`), replaced unregistered `manager.members.group_admission.created` with registered `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.PAYMENT.CREATED`.
  4. **Structure, RAG, Locales, Contracts, Docs & Tests:** Removed `ARCHITECTURE-EXCEPTION` (`repository.ts:201L -> 183L`, `over200=[]`), added `types.ts`, `guard.helper.ts`, `audit.helper.ts`, `ForbiddenException`, dotted `MANAGER.GROUP_ADMISSION.*`, PII-free envelope RAG (strips coordinator + nested `members`), EN/HI Roman Hinglish `1:1` (`6` error + `5` message keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `5/5` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`4/4`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 28 writable scope):**
  - `ADR-001` / `02`: 9 queried tables absent from read-only `backend/database-architecture/data-architecture-registry.json`; applied migration `1796600000026` drifted from live PG.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 29 (`backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit29.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=16`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`read.repository.ts=128L`, `repository.ts=104L`, `service.ts=140L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`5` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `emittedEventsCount=0`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **P0 Column Width Overflow & Live PG Drift (`ADR-001`):** Aligned DTO `templateCode <= 40` (was `64`), bounded `cardNumber <= 40` (`buildBoundedCardNumber`, was up to `44` chars), bounded `qrPayload <= 255`. Added explicit `::public.manager_member_id_cards_status_enum` cast and avoided fake `revision` updates (column absent in live PG). Applied migration `1796600000027` untouched.
  2. **Cross-Branch Isolation (`403`) Across All 5 Routes:** Added verified JWT actor extraction, `branchBelongsToLibrary`, branch-scoped joins (`m`, `sh`, `s`, `lk`, `bs`, `sub_i`, `ic`), and `403` cross-branch guards on `list`, `candidates`, `detail`, `generateCard`, and `recordPrint`.
  3. **`BigInt` Due Amount, Tenant Date, `FOR UPDATE` & Atomic `audit_logs`:** Replaced `due_minor::int` with `::bigint::text` + `parseSafeIdCardMinor`, used `resolveTenantBusinessDate()` (`libraries.timezone`), added `FOR UPDATE` lock on `recordPrint`, atomic redacted `public.audit_logs` (`$1..$10`: `ID_CARD_GENERATED`, `ID_CARD_PRINTED`), removed unregistered `manager.members.id_card.*` event names.
  4. **Structure, RAG, Locales, Contracts, Docs & Tests:** Split `repository.ts` (`271L`) into `audit.helper.ts` (`106L`) + `read.repository.ts` (`128L`) + `repository.ts` (`104L`), added `types.ts`, `guard.helper.ts`, `ForbiddenException`, `ConflictException`, dotted `MANAGER.ID_CARD.*`, PII-free envelope RAG (strips `memberName`, `phone`, `smartId`, `qrPayload`, `wifiPassword`, `wifiSsid`, `libraryId`), EN/HI Roman Hinglish `1:1` (`6` error + `5` message keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `5/5` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`4/4`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 29 writable scope):**
  - `ADR-001` / `02` / `18`: applied migration `1796600000027` drifted from live PG; tables absent from read-only `data-architecture-registry.json`; no `MEMBER.ID_CARD.*` events registered in `event-registry.constants.ts`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 30 (`backend/src/backend-manager/manager-modules/manager-members/members-new-admission`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit30.json`)
- **Unit tests:** `3/3 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=19`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`base.repository.ts=195L`, `repository.ts=181L`, `audit.helper.ts=131L`, `service.ts=137L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`4` keys), `featureSections=22`, `contractsCount=6`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **P0 Widths, Strict `paymentMode` & Calendar Dates:** Aligned DTO `gender <= 24` (was `32`), `department <= 80` (was `100`), removed silent `paymentMode -> 'CASH'` fallback (strict `@IsIn(['CASH','UPI','CARD','BANK'])` + `400`), added calendar-date guards (`dob`, `promiseDueDate`), HTML/control-char sanitize, non-v4 `IsUUID()`.
  2. **Cross-Branch Isolation (`403`) & Active Resource Locks:** Added verified JWT actor extraction, `branchBelongsToLibrary`, `403` cross-branch guards on all 4 routes, active plan & active branch shift checks (`404`), `FOR UPDATE` on `admin_seats`/`admin_lockers`/`admin_coupons`/`admin_enquiries`, branch-scoped referrer lookup & enquiry conversion (`403`), and `revision + 1` on `admin_seats`, `admin_lockers`, `admin_coupons`, `admin_enquiries` (no fake revision on tables without it).
  3. **`BigInt` Money/Coupon Math, Tenant Date, Explicit Enum Casts, Audit & 7 Registered Outbox Events:** Replaced all 4 `::int` option casts with `::bigint::text` + `parseSafeAdmissionMinor`, replaced float coupon math with `computeCouponDiscountMinorBigInt`, replaced `CURRENT_DATE` / server UTC / `Date.now()` receipt with `resolveTenantBusinessDate()` + `addUtcDaysIso` + `RCP-ADM-YYYYMMDD-XXXXXX`, added explicit PG enum casts on all 12 tables, atomic redacted `public.audit_logs` (`$1..$10`), and replaced unregistered `manager.members.new_admission.created` with 7 registered events (`ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.PAYMENT.CREATED`, `FINANCE.SECURITY_DEPOSIT.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.ENQUIRY.STATUS_UPDATED`).
  4. **Structure, RAG, Locales, Contracts, Docs & Tests:** Refactored `base.repository.ts` (`244 -> 195L`) & `repository.ts` (`266 -> 181L`) with `audit.helper.ts`, `guard.helper.ts`, `types.ts`, `ForbiddenException`, dotted `MANAGER.NEW_ADMISSION.*`, PII-free envelope RAG (strips `referrers`, `name`, `phone`, `email`, `libraryId`), EN/HI Roman Hinglish `1:1` (`6` error + `4` message keys, `0` Devanagari), `contracts/*` (`6/7`, `offlineTestable: true`), `4/4` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`3/3`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 30 writable scope):**
  - `ADR-001` / `02`: queried business tables absent from read-only `backend/database-architecture/data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 31 (`backend/src/backend-manager/manager-modules/manager-members/members-referral-bonus`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit31.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`read.repository.ts=114L`, `repository.ts=163L`, `service.ts=174L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`6` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `7 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **Cross-Branch Isolation (`403`) Across All 6 Routes:** Added verified JWT actor extraction, `branchBelongsToLibrary`, branch-scoped joins (`m`, `v`, `s`), and `403` cross-branch guards on `list`, `member-options`, `export-csv`, `create`, `approve`, and `delete`.
  2. **`BigInt` Money/Balance Math, Explicit Enum Cast & `revision + 1`:** Replaced float `Math.round(bonusMinor / 100)` & `Number(balance_minor)` with `BigInt` (`(big + 50n) / 100n` and `BigInt` balance comparison), preserved INR `₹` display format, added explicit `::public.admin_referral_payout_vouchers_mode_enum` cast, and bumped `revision = revision + 1` on `admin_members`, `admin_referrals` (approve/delete), and `admin_referral_payout_vouchers` (delete).
  3. **Bounded Formula-Safe CSV, Tenant Date, Atomic `audit_logs` & Registered Outbox:** Added `escapeRefCsvCell()` (neutralizes `^[=+\-@\t\r]`), bounded `EXPORT_MAX_ROWS=1000` (was `5000`), tenant `businessDate` filename (`libraries.timezone`), atomic redacted `public.audit_logs` (`$1..$10`), and replaced unregistered `manager.members.referral_bonus.*` with registered `FINANCE.REFERRAL.CREATED`, `FINANCE.REFERRAL.VOUCHER_ISSUED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED` (`event-registry.constants.ts:163,225,226`).
  4. **Structure, RAG, Locales, Contracts, Docs & Tests:** Split `repository.ts` (`353L`) & `service.ts` (`209L`) into `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `guard.helper.ts`, `types.ts`, `service.ts` (`over200=[]`), added `ForbiddenException`, `ConflictException`, dotted `MANAGER.REFERRAL_BONUS.*`, `buildPaginationMeta` (`totalPages=0`), `, id DESC/ASC` tie-breakers, PII-free envelope RAG (strips `referrer`, `referred`, `libraryId`), EN/HI Roman Hinglish `1:1` (`6` error + `6` message keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `6/6` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`4/4`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 31 writable scope):**
  - `ADR-001` / `02` / `18`: `admin_referrals` & `admin_referral_payout_vouchers` absent from read-only `data-architecture-registry.json`; no `FINANCE.REFERRAL.DELETED` registered in `event-registry.constants.ts`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 32 (`backend/src/backend-manager/manager-modules/manager-seats/seats-history`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit32.json`)
- **Unit tests:** `3/3 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=13`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`repository.ts=99L`, `service.ts=70L`), `noHeader=[]`, `errParity=true` (`5` keys), `msgParity=true` (`1` key), `featureSections=22`, `contractsCount=6`, `offlineTestable=true`
- **Checklist summary:** `35` rows (`19 ✅`, `0 ❌`, `5 ⚠️`, `11 —`)
- **Key fixes applied:**
  1. **P0 Status Enum Crash Fixed (`ADR-001`):** Validated `status` strictly against `ACTIVE|COMPLETED|RELEASED` (+ `ALL`), added explicit `::public.manager_seat_allocation_history_status_enum` cast, and documented migration `1796600000028` drift (`varchar` + `revision` vs live PG enum, no `revision`). Applied migration untouched.
  2. **Cross-Branch Isolation (`403`) & Branch-Scoped Joins:** Added verified JWT actor extraction, `branchBelongsToLibrary` (`404`), `branch_id` predicates on all joins (`s`, `m`, `sh`), and `403` cross-branch denial.
  3. **Pagination, Tie-Breaker, Null `member_code`, RAG PII & Structure:** Replaced `Math.max(1, ...)` with `buildPaginationMeta` (`totalPages=0` empty), added `, h.id DESC` tie-breaker, null-safe `member_code` fallback, aligned `reason <= 120`, HTML/control-char sanitize, non-v4 `IsUUID()`, dotted `MANAGER.SEATS_HISTORY.*`, `ForbiddenException`/`NotFoundException`, PII-free envelope RAG (`studentName`, `smartId`, `libraryId` stripped), EN/HI Roman Hinglish `1:1` (`5` error + `1` message key, `0` Devanagari), `contracts/*` (`6/7`), 22-section `feature.md`, `contract.md`, `forbidden.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`3/3`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 32 writable scope):**
  - `ADR-001` / `02`: `manager_seat_allocation_history` absent from read-only `data-architecture-registry.json`; applied migration `1796600000028` drifted from live PG.
  - `manager-core`: `manager-jwt-auth.guard.ts`, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## Unit 33 (`backend/src/backend-manager/manager-modules/manager-seats/seats-matrix`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit33.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=17`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `rawStatus=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`base.repository.ts=194L`, `repository.ts=200L`, `swap.helper.ts=99L`, `base-sql.helper.ts=94L`, `service.ts=196L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`8` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `7 ⚠️`, `3 —`)
- **Key fixes applied:**
  1. **P0 Ghost Enum `'TRANSFERRED'` Crash Fixed (`ADR-001`):** Live PG `manager_seat_allocation_history_status_enum` only allows `ACTIVE | COMPLETED | RELEASED`. Replaced `'TRANSFERRED'` in both `allocateSeat` and `swapSeats` with `'COMPLETED'::public.manager_seat_allocation_history_status_enum`, added explicit casts on `admin_seats_status_enum` and `admin_members_status_enum`, and capped DTO `reason` at `120` chars (live PG `varchar(120)`).
  2. **P0 Cross-Branch `403` Isolation Across All 8 Routes:** Extracted verified JWT actor (`actorId`, `actorBranchId`, `actorRole`, `requestId`) on both controllers, added `assertBranchBelongsToLibrary`, branch-scoped joins (`m`, `sh`, `lk`), branch-scoped shift lookup/fallback, `403` cross-branch swap rejection, and `branch_id` predicates on all updates.
  3. **`revision = revision + 1`, Tenant `businessDate`, Atomic `audit_logs` & Registered Outbox:** Added `revision = revision + 1` on all `admin_seats`/`admin_members` updates, replaced `CURRENT_DATE`/server UTC with `resolveTenantBusinessDate()` (`public.libraries.timezone`), added atomic redacted `public.audit_logs` (`$1..$10`), and replaced unregistered `manager.seats.matrix.*` with registered `ADMIN.SEATS_MATRIX.{SEAT_CREATED, SEAT_ALLOCATED, SEAT_VACATED, SHIFT_UPDATED, STATUS_UPDATED}` and `ADMIN.MEMBERS_DIRECTORY.UPDATED` (`event-registry.constants.ts:163,172-176`).
  4. **Structure, Pagination, RAG, Locales, Contracts, Docs & Tests:** Split `service.ts`, `base.repository.ts`, `repository.ts` into `types.ts`, `guard.helper.ts`, `audit.helper.ts`, `swap.helper.ts`, `base-sql.helper.ts` (`over200=[]`), added `ForbiddenException` (`403`), dotted `MANAGER.SEATS_MATRIX.*`, HTML/control-char sanitize, non-v4 `IsUUID()`/`ParseUUIDPipe()`, `buildPaginationMeta` (`totalPages=0`), `, s.id ASC` / `, m.id ASC` tie-breakers, PII-free envelope RAG (`student`, `studentName`, `smartId`, `phone`, `libraryId` stripped), EN/HI Roman Hinglish `1:1` (`6` err + `8` msg keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `8/8` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`5/5`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 33 writable scope):**
  - `ADR-001` / `02`: `admin_seats`, `admin_members`, `manager_seat_allocation_history` absent from read-only `data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`), smoke/load.

## Unit 34 (`backend/src/backend-manager/manager-modules/manager-settings/settings-branch-info`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit34.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=13`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`repository.ts=173L`, `service.ts=76L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`2` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **P0 Cross-Branch `403` Isolation (`GET /` & `PATCH /`):** Extracted verified JWT actor (`actorId`, `actorBranchId`, `actorRole`, `requestId`) on both controllers, enforced `resolveScopedBranchInfoId` (`403` on mismatch), and validated explicit `branchId` with `assertBranchInfoBelongsToLibrary` (`404` if missing).
  2. **P0 DTO Width Alignment (`wifiPassword <= 120`), Sanitization & Non-v4 UUID:** Fixed `wifiPassword` from `128` -> `120` (live PG `varchar(120)`), aligned `wifiSsid <= 120`, `wifiFrequency <= 80`, `supportEmail <= 254`, added HTML/control-char sanitize (control-char-only for `wifiPassword`), and switched `IsUUID('4')` -> `IsUUID()`.
  3. **Revision Bump, Tenant Timezone Dates & Redacted Atomic Audit/Outbox:** Added `revision = revision + 1` on `UPDATE public.admin_branch_settings`, tenant `libraries.timezone` date formatting (`profileCreatedDate`, `lastUpdatedDate`, `timezone`), atomic redacted `public.audit_logs` (`$1..$9`, NO raw `wifiPassword` — only `wifiPasswordChanged: boolean`), and registered outbox event `ADMIN.SETTINGS_BRANCHES.UPDATED` (`event-registry.constants.ts:177`).
  4. **RAG Secret/PII Strip, Locales, Contracts, Docs & Tests:** Redacted `wifiPassword`, `wifiSsid`, `wifiInstructions`, `supportEmail`, `supportPhone`, `email`, `phone`, `address`, `managerName`, `libraryId` in `?format=rag`; added `ForbiddenException`/`ConflictException`, dotted `MANAGER.BRANCH_INFO.*`, PG error mapping, `, bs.id ASC` tie-breaker, EN/HI Roman Hinglish `1:1` (`6` err + `2` msg keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `2/2` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`4/4`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 34 writable scope):**
  - `ADR-001` / `02`: `admin_branch_settings` absent from read-only `data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`), smoke/load.

## Unit 35 (`backend/src/backend-manager/manager-modules/manager-settings/settings-help-support`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit35.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=14`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`repository.ts=188L`, `service.ts=160L`), `noHeader=[]`, `errParity=true` (`6` keys), `msgParity=true` (`5` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `7 ⚠️`, `4 —`)
- **Key fixes applied:**
  1. **P0 Enum Casts & `subject <= 180` Width Alignment (`ADR-001`):** Validated `status` (`OPEN|IN_PROGRESS|RESOLVED|CLOSED|ALL`) and `priority` (`LOW|MEDIUM|HIGH|URGENT`) with explicit `::public.admin_support_tickets_status_enum` and `::public.admin_support_tickets_priority_enum` casts; reduced DTO `subject` maxLength from `200` -> `180` (live PG `varchar(180)`); added HTML/control-char sanitize and non-v4 `@IsUUID()`/`ParseUUIDPipe()`.
  2. **P0 Cross-Branch `403` Isolation (4 Ticket/Announcement Routes):** Extracted verified JWT actor context on both controllers, enforced `resolveScopedSupportBranch` (`403` on mismatch), `getTicketById` cross-branch `403`, and `assertSupportBranchBelongsToLibrary` (`404` if missing).
  3. **Tenant Timezone `valid_till`, Atomic `audit_logs`, Registered Outbox & Live DB Ping:** Replaced PG server UTC `CURRENT_DATE` with `resolveSupportBusinessDate()` (`libraries.timezone`), added atomic redacted `public.audit_logs` (`$1..$8`) + registered `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` (`event-registry.constants.ts:185`), and upgraded `getSystemStatus` to execute a real `SELECT 1 AS ok` ping (`DEGRADED` on failure without leaking error details).
  4. **Pagination, RAG, Locales, Contracts, Docs & Tests:** Replaced `Math.max(1, ...)` with `buildPaginationMeta` (`totalPages=0`), added `, id DESC`/`ASC` tie-breakers, `ForbiddenException`/`ConflictException`, dotted `MANAGER.SUPPORT.*`, PG error mapping, PII/`libraryId`-free envelope RAG, EN/HI Roman Hinglish `1:1` (`6` err + `5` msg keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `5/5` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`5/5`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 35 writable scope):**
  - `ADR-001` / `02`: `admin_support_tickets` and `admin_notices` absent from read-only `data-architecture-registry.json`.
  - `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, dedicated subsystem health probes, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`), smoke/load.

## Unit 36 (`backend/src/backend-manager/manager-modules/manager-settings/settings-security`)
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit36.json`)
- **Unit tests:** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **WET / Hygiene scan:** `nonTestTs=15`, `bom=0`, `devanagari=0`, `barrelCount=0`, `sibHits=0`, `totpLeak=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0`, `over200=[]` (`read.repository.ts=174L`, `repository.ts=188L`, `service.ts=143L`), `noHeader=[]`, `errParity=true` (`7` keys), `msgParity=true` (`5` keys), `featureSections=22`, `contractsCount=7`, `offlineTestable=true`, `missingEvs=[]`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `7 ⚠️`, `5 —`)
- **Key fixes applied:**
  1. **P0 Hardcoded TOTP Derivation Removed (`smartlibrary-manager-totp-v1`):** Replaced deterministic HMAC derivation from `userId` with `generateRandomBase32TotpSecret()` (`crypto.randomBytes(20)`) solely on new MFA enrollment; `GET` overview never invents fake deterministic secrets when `secret_ref` is absent.
  2. **P0 Deep RAG Redaction & Credential-Safe Audit/Outbox:** Recursively scrubbed nested `profile`, `twoFactor`, `activeSessions`, `loginHistory`, `secretKey`, `secretRef`, `qrPayload`, `ip`, `ipAddress`, `email`, `phone`, `managerName`, `libraryId` in `?format=rag`. Added atomic redacted `public.audit_logs` + registered outbox events (`ADMIN.SETTINGS_SECURITY.{POLICY_UPDATED,SESSION_REVOKED,OTHER_SESSIONS_REVOKED}`, `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`).
  3. **P0 Cross-Branch `403` Isolation, Revision Bump & Post-Commit Cache Invalidation:** Extracted verified JWT actor context across all 5 routes (incl. `libraryId` on `changePassword`), enforced `resolveScopedSecurityBranch` (`403`) + `assertSecurityBranchBelongsToLibrary` (`404`), bumped `admin_security_policies.revision = revision + 1`, and moved `CoreAuthorizationContextService.invalidateSession/invalidateUser` strictly AFTER `ds.transaction()` commit.
  4. **Structure, Contracts, Locales, Docs & Tests:** Split `repository.ts` (`444L`) & `service.ts` (`254L`) into `types.ts`, `mapper.ts`, `guard.helper.ts`, `audit.helper.ts`, `read.repository.ts`, `repository.ts`, `service.ts` (`over200=[]`), added `Unauthorized`/`Forbidden`/`NotFound`/`Conflict` exceptions with dotted `MANAGER.SECURITY.*`, EN/HI Roman Hinglish `1:1` (`7` err + `5` msg keys, `0` Devanagari), `contracts/*` (`7/7`, `offlineTestable: true`), `5/5` `contract.md`, `forbidden.md`, 22-section `feature.md`, `AI_REPAIR_SCOPE.md`, behavioral unit tests (`4/4`), live PG read-only test (`1/1`).
- **Host / shared follow-ups (outside Unit 36 writable scope):**
  - `ADR-001` / `02`: `admin_security_policies` and `admin_security_fraud_alerts` absent from read-only `data-architecture-registry.json`.
  - Operators should rotate/re-enroll any existing MFA rows previously created with the old deterministic secret derivation.
  - `manager-core`: `manager-idempotency.interceptor.ts` & `manager-jwt-auth.guard.ts` hardened separately below (2026-12-21); host outbox relay worker, global exception filter / HTTP runtime E2E, CI scanners (`eslint`/SAST/SCA/`gitleaks`), smoke/load remain open.

## Shared Infra Hardening — `backend/src/backend-manager/manager-core`
- **Date:** 2026-12-21
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.manager-core.json`)
- **Unit tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`LIVE_PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`PARITY_EXIT=0`)
- **Hygiene scan:** `nonTestTs=11`, `noHeader=[]`, `bom=0`, `devanagari=0`, `mojibake=0`, `runtimeDdl=0`, `anyHits=0`, `tsIgn=0`, `relImp=0`, `consoleHits=0`, `envHits=0` (`manager-navigation.controller.ts=111L`, `manager-navigation.service.ts=229L <= 300L`, `manager-jwt-auth.guard.ts=194L`, `manager-idempotency.interceptor.ts=183L`).
- **Key fixes applied:**
  1. **P0 `JwtAuthGuard` Hardening (`Rule 13`):** Strict JWT header decoding (`alg === 'HS256'`, `typ === undefined || 'JWT'`), base64url check, `timingSafeEqual`, finite `exp`, optional `nbf`, `tokenType` (`access` only), optional `JWT_ISSUER` / `JWT_AUDIENCE` checks, preserved `x-library-id` & branch `403` enforcement.
  2. **P0 `IdempotencyInterceptor` Hardening (`Rule 103`):** Removed inline `CREATE TABLE IF NOT EXISTS` DDL (uses applied migration `ManagerCoreIdempotencyCreateTable1796600000029` registered in `master-runtime-migrations.registry.ts:170,342`), added `DELETE`, strict UUIDv4 validation, canonical sorted-keys SHA-256 hash, `X-Cache: IDEMPOTENCY_HIT` replay header, dotted `errorCode` (`IDEMPOTENCY.KEY.INVALID`, `IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`, `IDEMPOTENCY.REQUEST.IN_PROGRESS`), PG-only path when DB initialized (bounded offline fallback `MAX_OFFLINE_CACHE=500`), and `finalize()` `inFlight` cleanup.
  3. **P0 `ManagerNavigationController` -> `ManagerNavigationService` Split (`Rules 03, 0G, 48, 75`):** Extracted `manager-navigation.service.ts` (`controller` `245L -> 111L`), removed fake `'active-tenant'`/`'active-manager'` & silent empty-success fallbacks (`401`), added `resolveVerifiedBranchId` (`403`), `revision = revision + 1`, `404` on 0-row `markNotificationRead`, non-v4 `ParseUUIDPipe()`, and deterministic `, id DESC`/`ASC` ordering.
  4. **P1 `ManagerI18nService` & `ManagerDomainEventService`:** Added recursive nested JSON flattening + `{{param}}` interpolation + null-byte guard in `ManagerI18nService`; added `eventName`/`libraryId` guards + `off()` + ephemeral-vs-outbox contract doc in `ManagerDomainEventService`. Applied migration `1796600000029` left untouched.

## Post-36/36 Follow-Up Hardening & Full-Repo Verification (2026-12-21)
- **Full Backend Typecheck & Build:** `npx tsc --noEmit` -> `TSC_EXIT=0`; `npm run build` (`build:persistence` + `build:plans-host`) -> `BUILD_EXIT=0`.
- **Unit, Outbox & SQL Parity:** `npm run test:manager` -> `36/36` suites (`179/179 PASS`, `TEST_MANAGER_EXIT=0`); touched suites (`manager-core`, `members-id-card-generator`, `members-referral-bonus`, `seats-matrix`) -> `19/19 PASS` (`TOUCHED_UNIT_EXIT=0`); `core-admin-domain-outbox-dispatch.test.mjs` -> `3/3 PASS` (`ADMIN_OUTBOX_EXIT=0`); `npm run test:core-superadmin-outbox` -> `3/3 PASS` (`SA_OUTBOX_EXIT=0`); `npm run test:core-outbox-dlq` -> `14/14 PASS` (`CORE_OUTBOX_EXIT=0`); `npm run test:sql-parity` -> `3/3 PASS` (`PARITY_EXIT=0`).
- **Rule 90 Encoding Scan (`src/backend-manager`, 1,197 files):** `bom=0`, `devanagari=0`, `mojibake=0`.
- **10 Domain-Root Master Docs & Postman Collections Synced:** Updated `*-backend-feature.md`, `*-backend-contract.md`, `*-dependencies.md`, and `*-collection.json` across all 10 domains (`36` submodules, `166` routes, `0` cross-domain imports, `0` missing contract/collection routes, `0` JSON parse errors, `Idempotency-Key: {{$guid}}` on mutations, real registered events and host contracts). `*-backend-forbidden.md` preserved intact.
- **Missing Registry Events & FE/BE Compatibility:**
  1. Registered `FINANCE.REFERRAL.DELETED`, `MEMBER.ID_CARD.GENERATED`, and `MEMBER.ID_CARD.PRINTED` in `src/core/event-registry.constants.ts` (`ADMIN_DOMAIN_EVENT_TYPES`).
  2. Emitted registered events atomically in `members-referral-bonus` (`deleteReferralBonus`) and `members-id-card-generator` (`generateCard`, `recordPrint` — PII/QR/Wi-Fi redacted).
  3. Added backward-compatible `studentName` alongside `student` in `seats-matrix` (`ManagerSeatsMatrixMapper.toSeatMatrixItem` + domain type; `studentName` stripped in RAG; `phone` on `/candidates` and authenticated `wifiPassword` on `settings-branch-info` preserved).
- **Host Admin/Manager Outbox Relay & Optional Redis `SETNX` Lease:**
  1. Added `CoreAdminDomainDispatchRepository` + `AdminDomainOutboxDispatchService` (Redis Streams `XADD`, bounded retry backoff, DLQ quarantine, optional consumer hook) and wired `adminWorker` (`${streamKey}:admin`) in `src/main.ts`.
  2. Added optional `MANAGER_IDEMPOTENCY_REDIS_LEASE` (`CoreIdempotencyRedisLeaseService`-compatible) hook in `IdempotencyInterceptor` (`IDEMPOTENCY.LEASE.BUSY -> 409`; PG durable fallback intact).
- **Read-Only Security & Live DB Operator Findings:**
  - `npm audit --omit=dev` (report-only, no install/fix): `4` vulnerabilities (`1` moderate `semver`, `3` high: `lodash` via `@nestjs/config@4.0.2`, `zod@4.1.13`).
  - `eslint`, `gitleaks`, `semgrep`: not installed locally. `pytest` is installed but intentionally not run (external Python API E2E is out of scope).
  - Read-only PG (`BEGIN READ ONLY` + `ROLLBACK`): `public.user_mfa_enrollments` has **`2` existing rows** (operator should rotate/re-enroll if created under the old deterministic derivation); `public.outbox_events` has **`156` `PENDING` rows** (`AUTH`: 113, `superadmin`: 16, `PLANS`: 13, `LIBRARIES`: 6, `NAVIGATION`: 3, `FEATURES`: 2, `AUTHORIZATION`: 1, `COMMUNICATION`: 1, `SUBSCRIPTIONS`: 1).
- **Remaining External / Owner-Decision Items (Not Modified):**
  - Read-only `backend/database-architecture/data-architecture-registry.json` (`ADR-001`) and `audit:wet-source` (`WET_EXIT=1`, pre-existing repo-wide owner/registry drift).
  - Applied migration drift (`1796600000026–028`, finance/members migrations) — forward reconciliation requires schema owner decision; applied migrations untouched.
  - `ManagerNavigationController`/`Service` placement in `manager-core/` (owner decision for future `manager-navigation` split).
  - `AUTH.*` and legacy lowercase `superadmin.*` outbox rows are outside the 3 registered relay arrays (`RESOURCE_CHANGE_EVENT_TYPES`, `SUPERADMIN_DOMAIN_EVENT_TYPES`, `ADMIN_DOMAIN_EVENT_TYPES`).
  - External Python API E2E, Selenium matrix, CI SAST/SCA/`gitleaks`, and load tests.

## Follow-Up A (1–4) & B (5–9) Execution Summary (2026-12-21)
- **A1 — Live Redis `SETNX` Lease Wired:** `ManagerCoreModule.register(redisLease?, systemStatusProbe?)` + `BackendManagerModule.register(...)` + `AppModule.register(...)` + `src/main.ts` ab `CoreIdempotencyRedisLeaseService` (`${namespace}:mgr`, TTL `30000ms`) ko `IdempotencyInterceptor` mein inject karte hain (Redis down hone par PG durable fallback intact).
- **A2 — `AUTH.*` & Legacy Lowercase `superadmin.*` Outbox Relays:** `AUTH_DOMAIN_EVENT_TYPES` (`AUTH.PASSWORD_RECOVERY.OTP_ISSUED`, `AUTH.SIGN_IN.LOGIN_FAILED`, `AUTH.SIGN_IN.SESSION_CREATED`) registered in `src/core/event-registry.constants.ts` + `CoreAuthDomainDispatchRepository` + `AuthDomainOutboxDispatchService` + `authWorker` (`${streamKey}:auth`) in `src/main.ts`. `CoreSuperadminDomainDispatchRepository` ab `7` legacy lowercase `superadmin.*` aliases ko canonical registered names + `legacy_event_type` metadata ke saath non-destructively relay karta hai (`129` existing `PENDING` DB rows untouched).
- **A3 — Subsystem Health Probes:** `CoreHostReadinessService` / `/health/ready` untouched (non-sensitive contract intact; `11/11 PASS`). `ManagerSettingsHelpSupportService.getSystemStatus` mein optional `MANAGER_SYSTEM_STATUS_PROBE` inject kiya gaya (`src/main.ts` se live Redis `PING` + outbox worker active status).
- **A4 — Loopback NestJS HTTP Runtime E2E:** Added `src/backend-manager/manager-core/manager-tests/integration/manager-http-runtime.e2e.test.mjs` testing real `NestExpressApplication` + `ValidationPipe` + `CoreApiExceptionFilter` + `JwtAuthGuard` + `RolesGuard` + `IdempotencyInterceptor` over HTTP (`401` missing/`alg:none`, `403` role/branch, `400` missing `Idempotency-Key`, `200` GET, `200` POST replay with `X-Cache: IDEMPOTENCY_HIT` & single DB write) → **`1/1 PASS`** (`HTTP_E2E_EXIT=0`).
- **B5 — `data-architecture-registry.json` (`implementedOwnershipOverlay`):** Added `10` manager entity+migration ownership pairs (`ownerRows: 75 → 85`). `audit:wet-source`: `totalIssues: 202 → 182`, **`managerIssues: 21 → 1`** (sirf documented Rule 2 `manager_idempotency_keys` framework infra exception).
- **B6 — Safe Forward Reconciliation Migration:** Added idempotent `1796600000050-ManagerCore-ReconcileFreshSchemaDrift.ts` registered in `MASTER_RUNTIME_MIGRATIONS` (all `13` live PG enum columns across `10` manager tables; NO-OP on existing live PG, aligns fresh DBs). Applied migrations untouched.
- **B7 — `manager-navigation` Domain Extraction (Rule 2):** Moved controller & service out of `manager-core/` into `src/backend-manager/manager-modules/manager-navigation/navigation-shell/` (`ManagerNavigationShellController`/`Service`, `ManagerNavigationShellModule`, `ManagerNavigationModule`). Domain sync: **`11` domains, `37` submodules, `170` routes, `0` cross-domain imports**.
- **B8 — Contract-Preserving Decisions ADR:** Documented in `src/backend-manager/ADR_CONTRACT_DECISIONS.md` (`seats-matrix` `/candidates` `phone` + additive `studentName`, `settings-branch-info` authenticated `wifiPassword`, `accounting-expenses` `APPROVED` delete note, `manager_idempotency_keys` Rule 2 exception).
- **B9 — Dependency Upgrades (`npm audit --omit=dev` — BLOCKED cleanly):** `npm install --save @nestjs/config@4.0.4 zod@4.6.7` aur `npm audit fix --omit=dev` dono pre-existing peer conflict (`@nestjs/swagger@12.1.3` requires `@nestjs/common@^12.0.0`, repo uses `@nestjs/common@11.2.12`) ke kaaran `ERESOLVE` par safely ruk gaye (`--force` / `--legacy-peer-deps` nahi lagaya). `4` advisories remain (`semver`, `lodash` via `@nestjs/config@4.0.2`, `zod@4.1.13`).
- **Fresh Verification Summary:** `FULL_TSC_EXIT=0`, `FULL_BUILD_EXIT=0`, `AUTH_ADMIN_OUTBOX_EXIT=0` (`5/5`), `SA_OUTBOX_EXIT=0` (`3/3`), `CORE_OUTBOX_EXIT=0` (`14/14`), `HOST_LIFE_EXIT=0` (`11/11`), `PARITY_EXIT=0` (`3/3`), `TOUCHED_UNIT_EXIT=0` (`10/10`), `HTTP_E2E_EXIT=0` (`1/1`), Rule 90 scan (`1,208` files: `bom=0`, `devanagari=0`, `mojibake=0`).

## Live Ops, Fresh-DB Replay, Redis Race & Load Verification (2026-12-21)
- **Existing MFA Check (`public.user_mfa_enrollments`):** `2` rows inspected read-only (no secret printed, no mutation):
  - Row `ACTIVE` (`user_id: e3a6d503-...`, `secretLen: 16`): `matchesAnyLegacyVariant = false` (checked `toB32`, `subarray(0,20/16)`, `hex`, `base64` of `HMAC-SHA256('smartlibrary-manager-totp-v1', user_id)`). Safe — NOT overwritten.
  - Row `RESET` (`user_id: 5f083450-...`): `secret_ref` already empty/null.
- **Fresh Empty DB Full 171-Migration Replay:** Caught and fixed real SQL quoting + `CHECK`-constraint drop bug in `1796600000050-ManagerCore-ReconcileFreshSchemaDrift.ts`! Re-ran all `171` migrations from live `src/` on a disposable temp DB (`library_os_mig_replay_*`, dropped cleanly after) → **`PASS` (`MASTER_MIGRATIONS_APPLIED=171`, `totalPublicTables=173`, `managerEnumColumnsCount=13/13`)**. Re-verified `TSC_EXIT=0` & `PARITY_EXIT=0` (`3/3`).
- **Live Redis 10-Client `SETNX` Race Test (`127.0.0.1:6379`):** **`PASS`** (`contenders: 10`, `winners: 1`, `busyRejections: 9`, `otherErrors: 0`, `releaseStatus: RELEASED`, `reacquireOk: true`, `strayKeysCleaned: 0`).
- **Live Outbox Drain Attempt (`156` `PENDING` rows):**
  - **`5` poison rows properly quarantined to `DEAD_LETTER`:** `4 × AUTH.SIGN_IN.LOGIN_FAILED` (nil UUID `00000000-0000-0000-0000-000000000000`) + `1 × SUBSCRIPTIONS.SUBSCRIPTION.CREATED` (`f6fe3f56-cd35-44db-92c7-58a160cf60d6`, missing/mismatched `events_log`).
  - **`151` valid `PENDING` rows blocked by local Redis version:** Windows Redis service is **`redis_version: 3.0.504`**, which returns **`ERR unknown command 'XADD'`** (Redis Streams requires **Redis 5.0+/7+**). All `151` rows cleanly restored to `attempt_count = 0, available_at = CURRENT_TIMESTAMP`.
- **Loopback HTTP Load Smoke (`ManagerNavigationShellController`, `NestExpressApplication`):** **`PASS`** (`100` requests, concurrency `20`, `errors: 0`, `p50: 22.24ms`, `p95: 96.83ms`, `max: 139.6ms`).
- **Offline `pytest backend-e2e/backend-manager-e2e`:** **`PYTEST_OFFLINE_EXIT=0`** (`75 skipped`, live mode intentionally NOT enabled because `backend-e2e/conftest.py` triggers `reset_test_db.mjs` against a full booted server).
- **Still External / Environment Upgrades Required:**
  - Upgrade local Redis from `3.0.504` → Redis `5+/7+` (Memurai / Docker / WSL2) so `XADD` drains the `151` `PENDING` outbox rows.
  - ~~Resolve `B9` peer conflict~~ → **RESOLVED (2026-12-21, Option 1):** Pinned `@nestjs/swagger` to `11.4.8`, upgraded `@nestjs/config` to `4.0.4` & `zod` to `4.6.7`, ran `npm audit fix --omit=dev` (resolved `semver`), restored `devDependencies` via `npm install`. `npm audit` & `npm audit --omit=dev`: **`found 0 vulnerabilities`**. Verified: `FULL_TSC_EXIT=0`, `FULL_BUILD_EXIT=0`, `TEST_MANAGER_EXIT=0` (`37/37` suites, `181/181 PASS`), `CORE_UNIT_EXIT=0` (`4/4 PASS`), `E2E_OUTBOX_EXIT=0` (`6/6 PASS`), `HOST_LIFE_EXIT=0` (`11/11 PASS`), `PARITY_EXIT=0` (`3/3 PASS`).
  - Live-write `pytest` (`E2E_LIVE_MANAGER=1`), Selenium UI E2E (`frontend_manager_e2e`), and CI `eslint`/`gitleaks`/`semgrep` require a booted full stack + isolated `library_os_test` DB.



