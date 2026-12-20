# Backend Superadmin Rule Checklist Tracker

**Scope:** `backend/src/backend-superadmin/superadmin-modules/`
**Stack:** NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ
**Progress:** **`45/45 submodules finished.`** (Strict `1:1` frontend↔backend submodule parity; `168/168` master migrations applied; NOT a whole-app production release certification.)
**Status:** Sabhi `45/45` unique superadmin submodules complete aur verified (`rule75Count=0`, `rawStatusCount=0`, `badEncCount=0`, `devLocalesCount=0`, `siblingImportsCount=0`, `pendingMigrations=0`).

## Scope Inventory (Y = 45 Unique Submodules)
| Unit | Exact Path | Status |
|---|---|---|
| 01 | `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports` | Kaam poora hua (re-verified; Rule 75 types.ts & Roman Hinglish HI locales fixed; host follow-ups noted) |
| 02 | `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports` | Kaam poora hua (re-verified; Rule 75 types.ts & Roman Hinglish HI locales fixed; host follow-ups noted) |
| 03 | `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports` | Kaam poora hua (re-verified; Rule 75 types.ts fixed; host follow-ups noted) |
| 04 | `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports` | Kaam poora hua (module-scoped; host follow-ups noted) |
| 05 | `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices` | Kaam poora hua (re-verified; Rule 75 search.repository split `187L/192L/200L` & SQL hardening fixed; host/Rule 0I follow-ups noted) |
| 06 | `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports` | Kaam poora hua (module-scoped; sibling write & host follow-ups noted) |
| 07 | `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions` | Kaam poora hua (module-scoped; sibling read & host follow-ups noted) |
| 08 | `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview` | Kaam poora hua (module-scoped; Rule 0I split & host follow-ups noted) |
| 09 | `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices` | Kaam poora hua (module-scoped; host & folder follow-ups noted) |
| 10 | `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center` | Kaam poora hua (re-verified; 4 Devanagari HI locales converted to Roman Hinglish; Rule 0I 5-module split & host follow-ups noted) |
| 11 | `backend/src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview` | Kaam poora hua (module-scoped; read-only joins, static infraHealth & host follow-ups noted) |
| 12 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention` | Kaam poora hua (module-scoped; migration 1796479600020 drift & host follow-ups noted) |
| 13 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations` | Kaam poora hua (module-scoped; migration 1796479600019 drift & host follow-ups noted) |
| 14 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management` | Kaam poora hua (module-scoped; host & optional folder follow-ups noted) |
| 15 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration` | Kaam poora hua (module-scoped; event registry, binary parser & host follow-ups noted) |
| 16 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-overview` | Kaam poora hua (module-scoped; sibling-write debt, static replica/RTO baseline, event registry & host follow-ups noted) |
| 17 | `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations` | Kaam poora hua (module-scoped; sibling write debt, event registry & host follow-ups noted) |
| 18 | `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview` | Kaam poora hua (strict 1:1 parity with frontend `features_overview`; co-located `tenant-overrides`, `51/51` tests PASS) |
| 19 | `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview` | Kaam poora hua (re-verified; 4 controllers raw numeric `@ApiResponse` status codes converted to `HttpStatus.*`; Rule 0I 8-module split & host follow-ups noted) |
| 20 | `backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup` | Kaam poora hua (module-scoped; event registry, host & single-route `30>25` notes documented) |
| 21 | `backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview` | Kaam poora hua (module-scoped; P0 takeover fixed; sibling-write debt, stale dist .mjs tests & host follow-ups noted) |
| 22 | `backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration` | Kaam poora hua (module-scoped; host, event registry & legacy dist .mjs test follow-ups noted) |
| 23 | `backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell` | Kaam poora hua (module-scoped; empty tables, event registry & host follow-ups noted) |
| 24 | `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog` | Kaam poora hua (module-scoped; Rule 0I `36>25`, Rule 82A query/PATCH notes & host follow-ups noted) |
| 25 | `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions` | Kaam poora hua (module-scoped; Rule 0I `44>25`, Rule 82A query/PATCH & RAG envelope notes, host follow-ups noted) |
| 26 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions` | Kaam poora hua (module-scoped; empty live table, event registry & host follow-ups noted) |
| 27 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs` | Kaam poora hua (module-scoped; empty dedicated table vs `audit_logs` `137` rows & host follow-ups noted) |
| 28 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall` | Kaam poora hua (module-scoped; event registry, Zod-vs-class-validator & host follow-ups noted) |
| 29 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security` | Kaam poora hua (module-scoped; event registry, Zod-vs-class-validator & host follow-ups noted) |
| 30 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa` | Kaam poora hua (module-scoped; recovery-code hashing, event registry, Zod-vs-class-validator & host follow-ups noted) |
| 31 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-overview` | Kaam poora hua (module-scoped; sibling audit write debt, event registry, view-permission mutation note & host follow-ups noted) |
| 32 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy` | Kaam poora hua (module-scoped; event registry, Zod-vs-class-validator & host follow-ups noted) |
| 33 | `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats` | Kaam poora hua (module-scoped; event registry, empty table, singular candidate table note, Zod-vs-class-validator & host follow-ups noted) |
| 34 | `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding` | Kaam poora hua (module-scoped; SVG data URL XSS review, applied migration 335L, event registry, Zod-vs-class-validator & host follow-ups noted) |
| 35 | `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general` | Kaam poora hua (module-scoped; bypass-key masking review, event registry, Zod-vs-class-validator & host follow-ups noted) |
| 36 | `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration` | Kaam poora hua (module-scoped; SVG data URL XSS, `penalty_per_day` numeric vs minor-unit `BIGINT`, event registry, Zod-vs-class-validator & host follow-ups noted) |
| 37 | `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers` | Kaam poora hua (module-scoped; sibling table read debt, event registry, minor-unit & host follow-ups noted) |
| 38 | `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview` | Kaam poora hua (module-scoped; Rule 0I `37>25`, promo/plan read joins, 4 pending events, minor-unit & host follow-ups noted) |
| 39 | `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets` | Kaam poora hua (module-scoped; dual table note, role-only auth, event registry & host follow-ups noted) |
| 40 | `backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs` | Kaam poora hua (module-scoped; read-only core `audit_logs` & host follow-ups noted) |
| 41 | `backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview` | Kaam poora hua (module-scoped; static baseline strings, view-permission mutation, event registry & host follow-ups noted) |
| 42 | `backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview` | Kaam poora hua (module-scoped; empty live table, disposable-DB `.mjs` test & host follow-ups noted) |
| 43 | `backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests` | Kaam poora hua (module-scoped; migration drift, dual table, event registry & host follow-ups noted) |
| 44 | `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory` | Kaam poora hua (module-scoped; Rule 0I `27>25`, shared table writes, `CREATE` vs `UPDATE` perm, event registry & host follow-ups noted) |
| 45 | `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions` | Kaam poora hua (module-scoped; co-located `users-security-accounts`, shared table writes & host follow-ups noted) |

## Unit 01 (`backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `9/9 PASS` (`UNIT_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS`
- **WET source audit:** `0` issues in `analytics-billing-reports` (other modules outside scope)
- **Encoding & size scan:** `TOTAL_FILES=35`, `NON_TEST_SOURCE_TS=19`, `BAD_ENC=0`, all files strictly within Rule 75 ceilings
- **Host / shared follow-ups (outside Unit 01 scope):**
  - `src/core/event-registry.constants.ts`: register `ANALYTICS.BILLING_REPORT.EXPORTED` (v1)
  - `src/core/http/filters/core-api-exception.filter.ts`: preserve `validationErrors` and domain `errorCode`
  - `superadmin-core-idempotency.interceptor.ts`: remove non-durable fallback when actor UUID is missing from `public.users`, avoid holding DB TX across handler
  - `src/core/database/`: 3 pre-existing `typecheck:all` errors (`run-master-migrations.ts`, `typeorm-tenant-data-source.test.ts`)
  - `frontend` doc drift (read-only): `superadmin_analytics_billing_reports_features.md` lists `/overview` while `url_config.ts` and backend use `/api/v1/superadmin/analytics/billing-reports`
  - Product/contract decisions: normalized MRR/ARR run-rate formula vs current `paidMinor` / `paidMinor * 12` (`ADR-001`), multi-currency FX rates (`CONTRACT_MISSING`), async BullMQ/S3 export (`Rule 23` / `Rule 110`), CI tools (`eslint`/SAST/SCA/gitleaks) not installed in `package.json`

## Unit 02 (`backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `9/9 PASS` (`UNIT_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS`
- **Encoding & size scan:** `TOTAL_FILES=36`, `NON_TEST_SOURCE_TS=19`, `BAD_ENC=0`, all files strictly within Rule 75 ceilings
- **Host / shared follow-ups (outside Unit 02 scope):**
  - `src/core/event-registry.constants.ts`: register `ANALYTICS.PLATFORM_REPORT.EXPORTED` (v1)
  - `src/core/http/filters/core-api-exception.filter.ts`: preserve `validationErrors` and domain `errorCode`
  - `superadmin-core-idempotency.interceptor.ts`: remove non-durable fallback when actor UUID is missing from `public.users`, avoid holding DB TX across handler
  - Product decision (`ADR-001`): period-over-period growth delta formula vs `netRetentionPercent`
  - Async BullMQ/S3 export (`Rule 23` / `Rule 110`) and CI tools (`eslint`/SAST/SCA/gitleaks)

## Unit 03 (`backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=35`, `NON_TEST_SOURCE_TS=19`, `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=true`, `LOCALE_MESSAGES_MATCH=true`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `8 ⚠️`, `5 —`)
- **Host / shared follow-ups (outside Unit 03 scope):**
  - `src/core/event-registry.constants.ts`: register `ANALYTICS.SECURITY_REPORT.EXPORTED` (v1)
  - `src/core/http/filters/core-api-exception.filter.ts`: preserve `validationErrors` and domain `errorCode`
  - `superadmin-core-idempotency.interceptor.ts`: remove non-durable fallback when actor UUID is missing from `public.users`, avoid holding DB TX across handler
  - Product/contract decisions: server-side masking of `items[].adminEmail` (currently returned for frontend Zod parity and masked in UI modal), `audit_logs` fallback event classification (`ELSE 'PERMISSION_CHANGED'`), async BullMQ/S3 export (`Rule 23` / `Rule 110`)
  - CI tools (`eslint`/SAST/SCA/`gitleaks`) not installed in `backend/package.json`; 3 pre-existing `typecheck:all` errors in `src/core/database/`

## Unit 04 (`backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=35`, `NON_TEST_SOURCE_TS=19`, `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=true`, `LOCALE_MESSAGES_MATCH=true`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `8 ⚠️`, `5 —`)
- **Host / shared follow-ups (outside Unit 04 scope):**
  - `src/core/event-registry.constants.ts`: register `ANALYTICS.USAGE_REPORT.EXPORTED` (v1)
  - `src/core/http/filters/core-api-exception.filter.ts`: preserve `validationErrors` and domain `errorCode`
  - `superadmin-core-idempotency.interceptor.ts`: remove non-durable fallback when actor UUID is missing from `public.users`, avoid holding DB TX across handler
  - Product/contract decision (`ADR-001`): `totalMembers`/`totalStaff`/`smsConsumed`/`whatsappConsumed` project `MASTER_DB` plan quota caps (`superadmin_saas_plans`) pending cross-DB `TENANT_DB` consumption aggregation; `adminEmail` returned for frontend Zod parity; async BullMQ/S3 export (`Rule 23` / `Rule 110`)
  - CI tools (`eslint`/SAST/SCA/`gitleaks`) not installed in `backend/package.json`; 3 pre-existing `typecheck:all` errors in `src/core/database/`

## Unit 05 (`backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`)
- **Date:** 2026-12-20 (re-opened & re-verified)
- **Changes applied (re-verification):**
  - Split `invoices-repositories/superadmin-billing-invoices-search.repository.ts` (`669L > 200L`) into `superadmin-billing-invoices-search.helpers.ts` (`187L`), `superadmin-billing-invoices-tx.helpers.ts` (`192L`), and slim facade `superadmin-billing-invoices-search.repository.ts` (`200L`), keeping exact exported APIs and SQL markers.
  - Hardened `saveAsync` `ON CONFLICT (id) DO UPDATE` with `WHERE public.superadmin_billing_invoices_records.deleted_at IS NULL`.
  - Added deterministic tie-breakers: `ORDER BY updated_at DESC, id DESC` (`allAsync`) and `ORDER BY name ASC, id ASC` (`listLibrariesAsync` + matched in `superadmin-billing-invoices-live-readonly.integration.test.mjs`).
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit05.json`)
- **Unit tests (freshly compiled):** `29/29 PASS` (`COMPILED_UNIT_EXIT=0`, 0 skipped — `invoices-tests/unit` & `financial-ledger-tests/unit`)
- **ESM `.mjs` unit tests:** `5/5 PASS` (`conditional-financial-schema`, `schema`) + `12/12 PASS` with alias loader (`draft-persistence`, `promotion-basis`, `MJS_LOADER_EXIT=0`); `post-boundary.test.mjs` blocked by missing `backend/dist/.../financial-ledger-write.repository.js` (relative `dist/` import).
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, 0 skipped via `--env-file=.env`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=102`, `nonTestTs=67`, `nonTestNonMigTs=60` (**Rule 0I split flagged**), `rule75`: only applied migration `1796600000011-SuperadminBillingSubscriptionsUsage-ConvertToRelational.ts:587>250` (Rule 19 untouched), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `siblingImports=[]`, `sqlIssues=[]`, all 3 locale pairs `match=true`.
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Structural / host / contract follow-ups (outside Unit 05 writable scope):**
  - **Rule 0I mandatory split:** folder merges 2 separate `@Module`s (`BillingInvoicesModule` + `AccountingFinancialLedgerModule`, `60` non-test non-mig `.ts` files). Splitting requires updating 3 external files: `superadmin-billing.module.ts`, `master-runtime-migrations.registry.ts`, `master-superadmin-schema.registry.ts`.
  - **Applied migration size (`Rule 19`):** `1796600000011-SuperadminBillingSubscriptionsUsage-ConvertToRelational.ts` (`587L`) untouched to avoid rewriting applied migrations.
  - **Relative `dist/` test:** `financial-ledger-tests/unit/superadmin-accounting-financial-ledger-post-boundary.test.mjs` imports from `backend/dist/...` (unbuilt).
  - **Sibling table coupling:** `billing-revenue-reports` directly reads/writes `public.superadmin_billing_invoices_records`, and `billing-transactions` reads it (noted in Units 06 & 07).
  - **Contract/product decisions:** `libraryId` optional in create schema (`CONTRACT_MISSING`); full credit note on unpaid invoice sets `Refunded` (preserved for `use-cases.test.ts`).
  - **Host follow-ups:** `event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, disposable DDL integration tests (`LIBRARY_TEST_ALLOW_DDL`), CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 06 (`backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=32`, `NON_TEST_SOURCE_TS=16`, `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=true`, `LOCALE_MESSAGES_MATCH=true`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `9 ⚠️`, `4 —`)
- **Ownership / host follow-ups (outside Unit 06 scope):**
  - `Rule 0A.2`: `WriteRepository.applyLateFee` directly updates sibling-owned `public.superadmin_billing_invoices_records` — move behind owner contract/endpoint in `billing-invoices` when authorized.
  - `src/core/event-registry.constants.ts`: register `BILLING.LATE_FEE.APPLIED` (v1).
  - `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 07 (`backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `9/9 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=28`, `NON_TEST_SOURCE_TS=12`, `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`21 ✅`, `0 ❌`, `7 ⚠️`, `7 —`)
- **Ownership / contract / host follow-ups (outside Unit 07 scope):**
  - `Rule 0A.2`: `ReadRepository` runs same-DB read-only SQL against sibling-owned `public.superadmin_billing_invoices_records` (owner: `billing-invoices`, zero writes/imports).
  - Contract note: `LIMIT 200` row cap with parameterized SQL filter pushdown; no server-side `page`/`limit` query params in frozen frontend contract; legacy unknown `gateway`/`method` values normalize to `'Razorpay'`/`'UPI'`.
  - Host follow-ups: `CoreApiExceptionFilter` (strips domain `errorCode`/`validationErrors`), full host JWT lifecycle audit, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 08 (`backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `47/47 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Schema & live read-only PostgreSQL tests:** `3/3 PASS` (`PG_SCHEMA_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=72`, `NON_TEST_SOURCE_TS=50` (**Rule 0I split flagged**), `HELPERS_LINES=115` (`<=120`), `WRITE_REPO_LINES=175` (`<=200`), `RUNTIME_REPO_LINES=195` (`<=200`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`20 ✅`, `0 ❌`, `13 ⚠️`, `2 —`)
- **Structural / contract / host follow-ups (outside Unit 08 writable scope):**
  - **Rule 0I mandatory split:** `50` non-test `.ts` source files (`>25`, `branches` + `branch_manager_assignments` + library lookup); splitting requires updating `superadmin-branches.module.ts`, `master-runtime-migrations.registry.ts`, `master-superadmin-schema.registry.ts`.
  - **Contract gaps:** `closeBranch` checks DTO-supplied `outstandingBooks`/`memberDuesMinor` (`.min(0).max(0)`) pending cross-DB balance contract; `transferManager` runtime path updates `branches` contact fields pending verified `userId` identity lookup for `branch_manager_assignments` history.
  - **Host follow-ups:** `event-registry.constants.ts` registration verification for `BRANCHES.*`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, disposable DDL integration test (`LIBRARY_TEST_ALLOW_DDL`), CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 09 (`backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (all JS + MJS freshly compiled/loaded):** `42/42 PASS` (`ALL_UNIT_EXIT=0`, 0 skipped — caught & fixed 4 real invariant bugs in `read.repository.ts`!)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=37`, `NON_TEST_SOURCE_TS=22`, `HELPERS_LINES=101` (`<=120`), `OVERVIEW_REPO_LINES=168` (`<=200`), `READ_REPO_LINES=81` (`<=200`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`20 ✅`, `0 ❌`, `11 ⚠️`, `4 —`)
- **Host / structural follow-ups (outside Unit 09 scope):**
  - Missing prescribed folders (`notices-dto/`, `notices-constants/`, `notices-mappers/`, `contracts/core-contracts.stub.ts`, `notices-tests/{fixtures,harness}/`); pre-existing applied 513L migration `1796600000012` left untouched.
  - `src/core/event-registry.constants.ts`: verify registration of `COMMUNICATION.NOTICE.{CREATED,UPDATED,BROADCAST,DELETED}` (v1).
  - `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 10 (`backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`)
- **Date:** 2026-12-20 (re-opened & re-verified)
- **Changes applied (re-verification):**
  - Converted 4 Devanagari `hi/` error JSON files to simple Roman Hinglish preserving exact keys (`localeParity: 6/6 match=true`, `devanagari=[]`):
    - `credit-overview-locales/hi/superadmin-messaging-wallets-credit-overview-errors.json`
    - `delivery-logs-locales/hi/superadmin-notifications-delivery-logs-errors.json`
    - `templates-locales/hi/superadmin-notifications-templates-errors.json`
    - `usage-locales/hi/superadmin-notifications-usage-errors.json`
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit10.json`)
- **Unit tests (all 12 JS suites freshly compiled):** `35/35 PASS` (`COMPILED_UNIT_EXIT=0`, 0 skipped)
- **ESM `.mjs` unit test (`notification-recipient-conditional`):** `5/5 PASS` (`MJS_UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, 0 skipped via `--env-file=.env`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `total=96`, `nonTestTs=57`, `nonTestNonMigTs=48` (**Rule 0I 5-module split flagged**), `rule75=[]`, `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `siblingImports=[]`, `sqlIssues=[]`, all 6 locale pairs `match=true`.
- **Checklist summary:** `35` rows (`26 ✅`, `0 ❌`, `7 ⚠️`, `2 —`)
- **Structural / ownership / host follow-ups (outside Unit 10 writable scope):**
  - **Rule 0I mandatory split:** merges 5 separate `@Module`s (`MessagingWalletsCreditOverviewModule`, `NotificationsDeliveryLogsModule`, `NotificationsOverviewDispatchModule`, `NotificationsTemplatesModule`, `NotificationsUsageModule`); requires updating `superadmin-communication.module.ts` & registries.
  - **Cross-role write (`P0-OWN`):** `overview-dispatch-write.helpers.ts` fans out notifications directly into `public.admin_notifications`.
  - **Host follow-ups:** `event-registry.constants.ts` for `COMMUNICATION.{WALLET.TOP_UP,TEMPLATE.UPSERTED,NOTIFICATION.DISPATCHED,NOTIFICATION.RETRIED}`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, disposable DDL tests (`LIBRARY_TEST_ALLOW_DDL`), CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 11 (`backend/src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, all dashboard SELECT queries executed)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=19`, `NON_TEST_SOURCE_TS=7` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`18 ✅`, `0 ❌`, `9 ⚠️`, `8 —`)
- **Ownership / contract / host follow-ups (outside Unit 11 scope):**
  - `P0-OWN`: read-only same-DB SELECTs across multiple domain-owned tables (zero writes/DDL/sibling imports).
  - Contract gap: `infraHealth` fields (`uptime`, `apiErrorRate`, `backupStatus`, `failedJobsCount`) return static readiness placeholders pending live ops telemetry contract.
  - Missing optional folders: `overview-dto/`, `overview-constants/`, `overview-domain/`, `overview-tests/{fixtures,harness}/`.
  - Host follow-ups: `CoreApiExceptionFilter`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 12 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `12/12 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, all 4 read repository queries verified against live PG schema)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=30`, `NON_TEST_SOURCE_TS=16` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `10 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 566L `read.repository.ts` & 302L `service.ts` into `retention-policy-dto/`, `read-helpers.ts` (`120L`), `row-mappers.ts` (`89L`), `read.repository.ts` (`170L`), `write.repository.ts` (`179L`), `service.ts` (`254L`).
  - Bound `SuperadminResponseInterceptor` on both controllers (+ OpenAPI `@ApiQuery`/`@ApiParam`/`@ApiResponse`).
  - Removed `ON CONFLICT ... deleted_at = NULL` soft-delete resurrection across all 3 writes (+ `WHERE ... deleted_at IS NULL` returning `404`).
  - Removed silent catches (`.catch(() => [])`, `catch { return null }`) so DB failures never bypass statutory legal holds; removed `Math.max(1, ...)` fake count & fake `new Date()` DB fallbacks.
  - Fixed `hydrateRule` inverted `isEnabled`, fixed `updateRule` partial PATCH preservation, fixed `activeLegalHoldsCount` excluding released holds via `DISTINCT ON`, fixed `audit_logs.resource_id` `$5::text`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions (`+ 409 ConflictException`), populated all 4 EN/HI Roman Hinglish locales, updated `7/7` manifest & docs, added live read-only PG test.
- **Follow-ups (outside Unit 12 scope):**
  - Historical migration `1796479600020` (`payload jsonb`) drifts from live PG typed columns — left untouched to preserve migration history.
  - Host follow-ups: register 4 `DATA_ARCHIVAL.*` events in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Missing optional folders: `constants/`, `types/`, `domain/`, `mappers/`, `fixtures/`, `harness/`; `core-contracts.stub.ts` reserved placeholder.

## Unit 13 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `11/11 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `listAsync` + `findByIdAsync` verified against live PG schema)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=37`, `NON_TEST_SOURCE_TS=23` (Rule 0I `<= 25`; no mandatory split), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`22 ✅`, `0 ❌`, `10 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 306L `store.repository.ts` & 306L `service.ts` into `store-helpers.ts` (`116L`), `store.repository.ts` (`153L`), `zod.dto.ts` (`82L`), `service.ts` (`227L`).
  - Bound `SuperadminResponseInterceptor` on both controllers (+ class-level `SuperadminIdempotencyInterceptor` on command controller + OpenAPI `@ApiParam`/`@ApiResponse`).
  - Fixed `ON CONFLICT` soft-delete resurrection (`WHERE ... deleted_at IS NULL` returning `404`), `$5::text` `audit_logs.resource_id`, `ORDER BY updated_at DESC, id DESC LIMIT 200`, and `23505 -> 409` / `22P02 -> 400` mapping.
  - Fixed `kind === 'SCHEDULE'` guard on `updateSchedule` & `toggleSchedule` (prevents mutating execution rows), added idempotent explicit `{ isActive, enabled }` toggle DTO, rejected empty `{}` PATCH body, tightened 5-field cron regex, and fixed `triggerFullBackup` spread order.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions (`+ 409 ConflictException`), populated all 4 EN/HI Roman Hinglish locales, updated `7/7` manifest & docs trio, added live read-only PG test.
- **Follow-ups (outside Unit 13 scope):**
  - Historical migration `1796479600019` (`payload jsonb`) drifts from live PG 42 typed columns — left untouched.
  - Contract placeholders kept for frontend schema compatibility: `estimatedCompletionTime: '2 minutes'` and active `nextRunTimestamp: 'Scheduled'`.
  - Host follow-ups: register 4 `BACKUP.*` events in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Missing optional folders: `operations-domain/`, `operations-tests/{fixtures,harness}/`; `core-contracts.stub.ts` reserved; 4-line re-export `backup-schedules-response.dto.ts` retained for compatibility.

## Unit 14 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `11/11 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `listAsync`, `getOverviewAsync`, `listTenantsAsync`, `listBranchesAsync`, `branchBelongsToLibraryAsync` verified)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=15` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERRORS_MATCH=True`, `LOCALE_MESSAGES_MATCH=True`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 526L `store.repository.ts` & extracted DTOs into `management-dto/superadmin-export-management.dto.ts` (`56L`), `store-helpers.ts` (`98L`), `read.repository.ts` (`157L`), `store.repository.ts` (`150L`), `service.ts` (`197L`).
  - Bound `SuperadminResponseInterceptor` on both controllers & class-level `SuperadminIdempotencyInterceptor` on command controller (+ OpenAPI `@ApiParam`/`@ApiQuery`/`@ApiResponse`).
  - Added cross-tenant branch ownership validation (`branchBelongsToLibraryAsync` -> `400 EXPORT.MANAGEMENT.BRANCH_TENANT_MISMATCH`), validated `?format=json|rag`, guaranteed `encryptionPassword` is never persisted/logged.
  - Added `EXPORT.JOB.CANCELLED` transactional outbox emission inside `cancelAsync`, fixed UTC `completedTodayCount` (`date_trunc('day', NOW() AT TIME ZONE 'UTC')`), fixed `audit_logs.resource_id` `$4::text`, added deterministic `, id DESC` / `, id ASC` tie-breakers + `Promise.all` + `23505 -> 409` / `22P02 -> 400`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions, populated all 4 EN/HI Roman Hinglish locales, updated `7/7` manifest & docs trio, added live read-only PG test.
- **Follow-ups (outside Unit 14 scope):**
  - Host follow-ups: register `EXPORT.JOB.QUEUED` & `EXPORT.JOB.CANCELLED` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - `encryptionPassword` accepted by request DTO for FE compatibility and never stored/logged (encrypted artifact worker not yet provisioned).
  - Missing optional folders: `management-constants/`, `management-types/`, `management-tests/{fixtures,harness}/`; `core-contracts.stub.ts` reserved placeholder.

## Unit 15 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `17/17 PASS` (`UNIT_EXIT=0`, 0 skipped; 4 unit suites)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `listAsync`, `getOverviewAsync`, `listErrorsCsvAsync`, `listLibrariesAsync`, `libraryExistsAsync`, `findByIdAsync` verified in `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=35`, `NON_TEST_SOURCE_TS=17` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true`, `LOCALE_MSG_MATCH=true`
- **Checklist summary:** `35` rows (`27 ✅`, `0 ❌`, `6 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 701L `store.repository.ts` & 428L `service.ts` cleanly under Rule 75 into `migration-dto/superadmin-import-migration.dto.ts` (`84L`), `migration-types/superadmin-import-migration.types.ts` (`116L`), `migration-domain/superadmin-import-migration-row-validator.domain.ts` (`112L`), `store-helpers.ts` (`104L`), `read.repository.ts` (`159L`), `store.repository.ts` (`176L`), `service.ts` (`183L`).
  - Bound `SuperadminResponseInterceptor` on both controllers & class-level `SuperadminIdempotencyInterceptor` on command controller + OpenAPI `@ApiParam`/`@ApiQuery`/`@ApiResponse`.
  - Fixed canonical Rule 50 outbox events (`IMPORT.BATCH.VALIDATED`, `IMPORT.BATCH.COMMITTED`, `IMPORT.BATCH.ROLLED_BACK`), `audit_logs.resource_id` `$5::text` cast, real `oldValue.status` in rollback, active `libraries` existence check on submit, cross-tenant commit mismatch (`409`), `failedRecords > 0` commit block (`409`), `imported_records=0` while `VALIDATED` (computed on commit by strategy), exact non-overlapping row validation counts, unparsed binary payload guard (`totalRows=0, canProceed=false`), `?format=json|rag` validation, `toRequiredIso`/`toNullableIso`, no `'superadmin'` fake actor fallback, `Promise.all`, deterministic tie-breakers (`, b.id DESC` / `, id ASC`), and PG `23505 -> 409` / `22P02 -> 400`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions, populated all 4 EN/HI Roman Hinglish locales, updated `7/7` manifest & `AI_REPAIR_SCOPE.md`, updated `contract.md`, created missing 22-section `feature.md` & `forbidden.md`, expanded `use-cases.test.ts`, and added live read-only PG integration test.
- **Follow-ups (outside Unit 15 scope):**
  - Host follow-ups: register `IMPORT.BATCH.VALIDATED`, `IMPORT.BATCH.COMMITTED`, `IMPORT.BATCH.ROLLED_BACK` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Server-side binary `.xlsx`/`.mrc` parser worker and actual target-table ingestion/rollback worker not yet provisioned (`bullmq` not installed).
  - Missing optional folders: `migration-constants/`, `migration-tests/{fixtures,harness}/`; `core-contracts.stub.ts` reserved placeholder.

## Unit 16 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`POSTURE_UNIT_EXIT=0` `3/3` + `CONTRACT_UNIT_EXIT=0` `1/1`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, all 5 read queries verified in `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=31`, `NON_TEST_SOURCE_TS=11` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true`, `LOCALE_MSG_MATCH=true`
- **Checklist summary:** `35` rows (`23 ✅`, `0 ❌`, `9 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 719L `superadmin-data-resilience.repository.ts` cleanly under Rule 75 into `posture-dto/superadmin-data-resilience.dto.ts` (`23L`), `posture-types/superadmin-data-resilience.types.ts` (`78L`), `posture-repositories/superadmin-data-resilience-helpers.ts` (`110L`), `read.repository.ts` (`166L`), `repository.ts` (`175L`), `service.ts` (`99L`).
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller + strict `?format=json|rag` validation + OpenAPI `@ApiQuery`/`@ApiResponse`.
  - Fixed `ON CONFLICT` soft-delete resurrection (`WHERE ... deleted_at IS NULL` returning `409`), canonical Rule 50 outbox events (`DATA_OVERVIEW.QUICK_BACKUP.QUEUED`, `DATA_OVERVIEW.RESTORE_DRILL.EXECUTED`), `audit_logs.resource_id` `$6::text` cast, honest zero-backup `rpoStatus = 'BREACHED'` & zero-drill `lastDrillPassRate = 0`, deterministic `, id DESC` tie-breakers on all 6 ordered queries, no fake `new Date()` activity timestamps, and PG `23505 -> 409` / `22P02 -> 400`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions (`+ 409 ConflictException`), populated all 4 EN/HI Roman Hinglish locales, updated `7/7` manifest & `AI_REPAIR_SCOPE.md`, rewrote stale `contract.md` (had `"No active HTTP endpoints"`!), updated `forbidden.md`, created missing 22-section `feature.md`, expanded unit tests, and added live read-only PG integration test.
- **Follow-ups (outside Unit 16 scope / preserved debt):**
  - Sibling-table direct writes (`queueQuickBackupAsync` -> `superadmin_backup_operations_records`, `runRestoreDrillAsync` -> `superadmin_restore_operations_records`) preserved for FE cockpit compatibility and tracked honestly as `P0-OWN` debt.
  - Static baseline values `rtoMinutes: 60` and `multiRegionReplicaHealthy: true` remain pending replica-lag/failover telemetry integration.
  - Mixed folder prefixes (`overview-*`, `posture-*`, `data-resilience-posture-mappers/`) preserved to avoid breaking existing module/external paths.
  - Host follow-ups: register `DATA_OVERVIEW.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq` worker provisioning, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 17 (`backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `11/11 PASS` (`UNIT_EXIT=0`, 0 skipped; 3 unit suites)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `listAsync`, `getOverviewAsync`, `listSnapshotsAsync`, `listDrillsAsync`, `libraryExistsAsync` verified in `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=30`, `NON_TEST_SOURCE_TS=14` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true`, `LOCALE_MSG_MATCH=true`
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 611L `store.repository.ts` cleanly under Rule 75 into `operations-dto/superadmin-restore-operations.dto.ts` (`39L`), `operations-types/superadmin-restore-operations.types.ts` (`100L`), `operations-mappers/superadmin-restore-operations-rag.mapper.ts` (`43L`), `helpers.ts` (`119L`), `read.repository.ts` (`145L`), `store.repository.ts` (`147L`), `service.ts` (`157L`).
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller + strict `?format=json|rag` (with local `RagMapper`) + UUID check on `?tenantId=` + OpenAPI `@ApiParam`/`@ApiResponse`.
  - Fixed canonical Rule 50 outbox events (`RESTORE.OPERATION.REQUESTED`, `RESTORE.SANDBOX_DRILL.TRIGGERED`, `RESTORE.SNAPSHOT.CHECKSUM_VERIFIED`), `audit_logs.resource_id` `$6::text` cast, removed hardcoded `'superadmin'` actor fallback, added `AND l.deleted_at IS NULL` on `libraries` join, active `libraries` existence check on restore/drill, mismatched `targetLibraryId`/`targetTenantId` refine, no `Date.now()` timestamp fabrication in `retentionExpiresAt`, deterministic `, id DESC` tie-breakers on all 3 ordered queries, and PG `23505 -> 409` / `22P02 -> 400`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions (`+ 409 ConflictException`), populated all 4 EN/HI Roman Hinglish locales, cleaned `7/7` manifest (removed stale duplicate keys + stale `superadmin-restore` domain) & `AI_REPAIR_SCOPE.md`, updated `contract.md`, created missing 22-section `feature.md` & `forbidden.md`, expanded `use-cases.test.ts` (including `actorId`/`roleId` controller test), and added live read-only PG integration test.
- **Follow-ups (outside Unit 17 scope / preserved debt):**
  - Sibling-table direct write in `markChecksumVerifiedAsync` (`superadmin_backup_operations_records.verification_status`) preserved for FE behavior and tracked honestly as `P0-OWN` debt.
  - Static baseline values (`simulatedRtoMinutes: 5`, `tenantIsolationPass: true`, `tenantIsolationGuarantee: true`, `sandboxIsolationVerified: true`) remain pending real restore worker integration.
  - Host follow-ups: register `RESTORE.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq` worker provisioning, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Missing optional folders: `operations-constants/`, `operations-domain/`, `operations-tests/{fixtures,harness}/`; `core-contracts.stub.ts` reserved placeholder.

## Unit 18 (`backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `49/49 PASS` (`UNIT_EXIT=0`, 0 skipped; 9 unit suites: 7 overview + 2 tenant-overrides)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `allAsync`, `listTenantsAsync`, `listAsync`, `findByIdAsync` verified in `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=71`, `NON_TEST_SOURCE_TS=42` (**Rule 0I split flagged**: `>25`, 2 `@Module`s, 3 lifecycles), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, all 3 locale pairs match (`true`)
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `6 ⚠️`, `4 —`)
- **Key fixes applied:**
  - Split 315L `overview-search.repository.ts` & 297L `tenant-overrides-search.repository.ts` cleanly under Rule 75 (`overview-helpers.ts`, `overview-tenants-read.repository.ts`, `overview-search.repository.ts`, `tenant-overrides-helpers.ts`, `tenant-overrides-search.repository.ts`).
  - Bound `SuperadminResponseInterceptor` on all 4 controllers + class-level `SuperadminIdempotencyInterceptor` on both command controllers + strict `?format=json|rag` validation on `tenant-overrides-query.controller.ts` + removed double-envelope in `listLibraries()` + OpenAPI `@ApiQuery`/`@ApiParam`/`@ApiResponse`.
  - Removed duplicate full-table scan in `platform-module-state-query.service.ts` (loads `allAsync()` once and filters in memory).
  - Fixed `audit_logs.resource_id` (`NULL` -> `$5::text` in overview, dropped non-UUID -> `$5::text` in tenant-overrides), canonical Rule 50 events (`FEATURES.PLATFORM_DEFAULT.UPDATED`, `FEATURES.TENANT_OVERRIDE.SAVED`, `FEATURES.TENANT_OVERRIDE.DELETED`), removed hardcoded `'superadmin'` actor fallback on override delete, guarded `ON CONFLICT ... WHERE deleted_at IS NULL` (`409` on soft-deleted rows), unguarded `JSON.parse(api_endpoints)` -> structured `500`, deterministic `, id DESC`/`id ASC` tie-breakers + `LIMIT` + `Promise.all` on `listTenantsAsync`, and PG `23505 -> 409` / `22P02 -> 400`.
  - Upgraded structured `{ errorCode, messageKey, message }` exceptions (`+ 409 ConflictException`) in both modules, populated all 6 EN/HI Roman Hinglish locale JSONs, updated `7/7` manifest & `AI_REPAIR_SCOPE.md`, updated `contract.md`, created missing 22-section `feature.md`, updated `features-overview.harness.ts` (`RETURNING module_id`), expanded `tenant-overrides-use-cases.test.ts`, and added live read-only PG integration test.
- **Follow-ups (outside Unit 18 scope):**
  - Rule 0I mandatory split: separate `FeaturesTenantOverridesModule` into sibling `features-tenant-overrides/` (requires updating `superadmin-features.module.ts`).
  - Host follow-ups: register `FEATURES.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Missing optional folders: `tenant-overrides-domain/`, `tenant-overrides-tests/{fixtures,harness}/`.

## Unit 19 (`backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`)
- **Date:** 2026-12-20 (re-opened & re-verified)
- **Changes applied (re-verification):**
  - Replaced all raw numeric `@ApiResponse({ status: N })` codes with NestJS `HttpStatus.*` enums across 4 controllers:
    - `endpoints-controllers/superadmin-webhooks-endpoints-command.controller.ts`
    - `endpoints-controllers/superadmin-webhooks-endpoints-query.controller.ts`
    - `retries-controllers/superadmin-webhook-deliveries-retries-command.controller.ts`
    - `retries-controllers/superadmin-webhook-deliveries-retries-query.controller.ts`
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors via `scratch/tsconfig.unit19.json`)
- **Unit tests (all 16 suites freshly compiled):** `60/60 PASS` (`32/32` across 11 compiled unit suites + `28/28` across 5 contract/conditional suites after copying `.ts/.md/.json` into `scratch/unit19-dist/`, `RECHECK_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, 0 skipped, all 8 module repositories verified in `BEGIN READ ONLY` + `ROLLBACK`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `total=150`, `nonTestTs=100`, `nonTestNonMigTs=85` (**Rule 0I 8-module split flagged**), `rule75`: only applied migration `1796600000014-SuperadminIntegrationsAndDataOps-ConvertToRelational.ts:670>250` (`Rule 19` untouched), `badEnc=[]`, `devanagari=[]`, `rawStatus=[]`, `siblingImports=[]`, `sqlIssues=[]`, all 14 locale pairs `match=true`.
- **Checklist summary:** `35` rows (`27 ✅`, `0 ❌`, `6 ⚠️`, `2 —`)
- **Follow-ups (outside Unit 19 scope):**
  - **Rule 0I mandatory split:** separate 8 `@Module`s (`IntegrationsOverviewModule`, `IntegrationsProvidersModule`, `IntegrationsLogsModule`, `ApiAccessKeysModule`, `ApiRateLimitsPolicyModule`, `IntegrationEntitlementsPlanAccessModule`, `WebhooksEndpointsModule`, `WebhookDeliveriesRetriesModule`) into sibling submodules (requires updating `superadmin-integrations.module.ts`).
  - **Applied migration size (`Rule 19`):** `1796600000014-SuperadminIntegrationsAndDataOps-ConvertToRelational.ts` (`670L`) untouched.
  - **Host follow-ups:** `event-registry.constants.ts` (8 `WEBHOOK.*`/`API_ACCESS.*`/`INTEGRATION.*`/`API_RATE_LIMIT.*` events), `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor`, disposable DDL tests (`LIBRARY_TEST_ALLOW_DDL`), CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 20 (`backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled + source-inspecting):** `38/38 PASS` (`COMPILED_UNIT_EXIT=0` `6/6` across 2 compiled suites + `SRC_UNIT_EXIT=0` `32/32` across 6 source suites, 8 test files total, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, real existing draft row verified in `BEGIN READ ONLY` + `ROLLBACK`; table has `2` rows and `4` active libraries)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=50`, `NON_TEST_SOURCE_TS=30` (`nonTestNonMigTs=28`; Rule 0I: 1 route + 1 core entity lifecycle, NOT split solely on file count), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true` (`9`), `LOCALE_MSG_MATCH=true` (`3`)
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Bound `SuperadminResponseInterceptor` on both controllers (idempotency interceptor already on command controller), removed fake `Date.now() + 60_000` JWT expiry fallback (fails closed with `0 -> 403`), added strict `?format=json|rag` validation and OpenAPI `@ApiHeader`/`@ApiBody`/`@ApiParam`/`@ApiQuery`/`@ApiResponse` (`409`).
  - Split 268L `state.repository.ts` cleanly under Rule 75 into `superadmin-libraries-onboarding-setup-state-helpers.ts` (`157L`) and slim `superadmin-libraries-onboarding-setup-state.repository.ts` (`166L`).
  - Fixed canonical Rule 50 outbox events (`LIBRARIES.ONBOARDING.SAVED` for `step < 4`, `LIBRARIES.ONBOARDING.COMPLETED` for `step >= 4`), `audit_logs.resource_id` `$3::text` cast, correlated `requestId`, deterministic `, id DESC` tie-breakers, empty UPDATE/INSERT guards (`409`/`500`), soft-deleted draft conflict guard (`409`), and PG `23505 -> 409` / `22P02,23514,23503 -> 400` mapping.
  - Added `.max(100)` bounds on `shifts` and `plans` in `OnboardingSaveRequestSchema` (matching DB CHECK constraints), strict UUID check on `libraryId` in `queryService.getStateJson`/`getStateRag`, and structured `messageKey` in `SuperadminLibrariesOnboardingSetupException`.
  - Populated all 4 EN/HI Roman Hinglish locale JSONs (`9` errors, `3` messages, `100%` key parity), created 8-state mock fixture `onboarding-setup-tests/fixtures/superadmin-libraries-onboarding-setup-mock-scenarios.ts`, updated `contracts/required-core-contracts.json` (`mockCatalogImplemented: true`), `contract.md`, and stale service names in `feature.md`.
  - Expanded `command-workflows.spec.ts` and `use-cases.test.ts` and added live read-only PG test `onboarding-setup-tests/integration/superadmin-libraries-onboarding-setup-pg-readonly.integration.test.ts`.
- **Follow-ups (outside Unit 20 scope):**
  - Rule 0I note: `NON_TEST_SOURCE_TS=30` (`>25`) but single frontend route/tab + 1 primary entity lifecycle; do NOT split solely on file count.
  - Host follow-ups: register `LIBRARIES.ONBOARDING.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq` worker provisioning, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Disposable DDL integration test (`superadmin-libraries-onboarding-setup-postgres.integration.test.mjs`) requires an empty `library_test_*` DB (`LIBRARY_TEST_ALLOW_DDL=YES_I_CREATED_A_DISPOSABLE_DB`); existing user DB was NOT altered.

## Unit 21 (`backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled + source):** `15/15 PASS` (`COMPILED_UNIT_EXIT=0` `5/5` across `command-workflows.spec.ts` + `use-cases.test.ts`; `SRC_UNIT_EXIT=0` `10/10` across `directory-filter.test.ts` + `enriched-directory.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` + `ROLLBACK`; live DB has `4` active libraries, `5` plans, `9` users directory records, `0` subscriptions)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=48`, `NON_TEST_SOURCE_TS=28` (`nonTestNonMigTs=28`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`8`)
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `8 ⚠️`, `3 —`)
- **Key fixes applied:**
  - **P0 Security fix** in `superadmin-libraries-overview-admin-account.repository.ts`: blocked account takeover (`ON CONFLICT (email) DO UPDATE` overwriting existing `public.users.password_hash`/`status` -> existence check + `ON CONFLICT (email) DO NOTHING` throwing `409 ConflictException`), removed `deleted_at = NULL` soft-delete resurrection on `superadmin_users_directory_records` (`WHERE deleted_at IS NULL RETURNING id` -> `409`), and added `AND deleted_at IS NULL` on `role_user_assignments` update.
  - Bound `SuperadminResponseInterceptor` on both controllers (passes through `{ success: true }` and `?format=rag` without double-wrap); trimmed `command.controller.ts` with `prepare()` and `mapPgError()` (`<=200L`); added PG error mapping (`23505->409`, `22P02/23503/23514->400`) on `createAdminAccount` and `startImpersonation`; added strict `?format=json|rag` validation on `query.controller.ts`; added OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery`/`@ApiResponse`.
  - Upgraded `SuperadminLibrariesOverviewException` with structured `messageKey` (backward compatible with 3-arg callers).
  - Populated all 4 EN/HI Roman Hinglish locale JSONs (`8` errors, `8` messages, exact key parity), updated `contracts/required-core-contracts.json` (`mockCatalogImplemented: true`).
  - Expanded `use-cases.test.ts` with existing-email takeover & soft-deleted directory conflict tests, and added live read-only PG test `overview-tests/integration/superadmin-libraries-overview-pg-readonly.integration.test.ts`.
- **Follow-ups (outside Unit 21 scope / preserved debt):**
  - `P0-OWN` sibling-table debt: `admin-account.repository.ts` directly reads/writes `public.superadmin_users_directory_records` (owned by `users-directory`) plus `public.users`/`roles`/`role_user_assignments`; preserved for `POST :id/admin-account` contract compatibility.
  - `createAdminAccount` & `startImpersonation` validate `Idempotency-Key` presence but do not yet replay through `CoreIdempotencyTransactionRepository` (unlike `executeCommand` & `softDelete`); `startImpersonation` gates audit/outbox write on `DETAIL` read permission.
  - `executeCommand` keeps emitting `LIBRARIES.LIBRARY.UPDATED` for `status`/`settings` until host event registry registers `LIBRARIES.LIBRARY.STATUS_CHANGED` and `LIBRARIES.MODULES.UPDATED`.
  - Legacy `.mjs` tests (`directory-http.test.mjs`, `host.test.mjs`, `runtime.test.mjs`, `account-create.test.mjs`) import prebuilt `dist/` (`account-create.test.mjs` references removed `account-create.service.js`); host follow-ups (`CoreApiExceptionFilter`, `bullmq`, CI scanners, 3 pre-existing `src/core/database/` TS errors) remain open.

## Unit 22 (`backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `2/2 PASS` (`UNIT_EXIT=0`, `use-cases.test.ts`, 0 skipped; caught and fixed `NotFoundException` passthrough bug in `mapProfilePgError`!)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; live DB has `33` active users, `2` MFA enrollments, `93` active sessions)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=31`, `NON_TEST_SOURCE_TS=18` (Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`4`)
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `4 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 349L `libraries-profile-configuration.module.ts` cleanly under Rule 75 & Rule 7 into `profile-configuration-repositories/superadmin-libraries-profile-configuration-helpers.ts`, `profile-configuration-repositories/superadmin-libraries-profile-configuration.repository.ts`, and slim `libraries-profile-configuration.module.ts` (`49L`).
  - **P0 Security fix:** Removed fake `Date.now() + 3_600_000` JWT expiry fallback in both controllers (checks `expiresAtMs`, then `exp * 1000`, otherwise `0 -> 403`).
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller + strict `?format=json|rag` validation + OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse` (`409`).
  - Fixed `audit_logs.resource_id` `$2::text` cast, added deterministic `, id DESC` tie-breakers + `Promise.all` on telemetry queries, checked all `public.users` rows for email conflicts (including soft-deleted), replaced fabricated password revision fallback with `NotFoundException` empty-`RETURNING` guard, fixed `NotFoundException` passthrough in `mapProfilePgError`, mapped PG `23505->409` / `22P02,23503,23514->400`, and masked email PII in `mapLibraryProfileToRagMarkdown`.
  - Upgraded `SuperadminLibrariesProfileConfigurationException` with `messageKey`, populated all 4 EN/HI Roman Hinglish locale JSONs (`7` errors, `4` messages, exact key parity), created 8-state mock fixture `profile-configuration-tests/fixtures/superadmin-libraries-profile-configuration-mock-scenarios.ts`, updated `contracts/required-core-contracts.json` (`mockCatalogImplemented: true` + `LIBRARIES.PROFILE.PASSWORD_CHANGED`), expanded `use-cases.test.ts`, and added live read-only PG test.
- **Follow-ups (outside Unit 22 scope):**
  - Host follow-ups: register `LIBRARIES.PROFILE.UPDATED` & `LIBRARIES.PROFILE.PASSWORD_CHANGED` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.
  - Legacy `superadmin-libraries-profile-configuration-runtime.test.mjs` imports prebuilt `dist/` (not overwritten).

## Unit 23 (`backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `2/2 PASS` (`UNIT_EXIT=0`, `superadmin-navigation-shell.service.test.ts`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `preferences: 0`, `activeAlerts: 0`, `alertReads: 0`, missing actor returned `status: 'UNKNOWN'`, `name: ''`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=28`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=15`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`6`)
- **Checklist summary:** `35` rows (`27 ✅`, `0 ❌`, `5 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 413L `superadmin-navigation-shell.repository.ts` cleanly under Rule 75 into `superadmin-navigation-shell-helpers.ts`, `superadmin-navigation-shell-read.repository.ts`, and slim `superadmin-navigation-shell.repository.ts`.
  - Created missing required artifacts: `AI_REPAIR_SCOPE.md`, `contracts/required-core-contracts.json` (`6/7` slots + 4 `emittedEvents` + `mockCatalogImplemented: true`), `contracts/core-contracts.stub.ts`, docs trio (`contract.md`, `forbidden.md`, 22-section `feature.md`), `constants/`, `types/`, `exceptions/`, `domain/`, `mappers/` (PII-safe RAG masking email), `locales/{en,hi}/` (`7` errors, `6` messages, Roman Hinglish), and 8-state mock fixture.
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller + strict `?format=json|rag` on query controller + `page <= 10000` bound + OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery`/`@ApiResponse`.
  - Removed fake `'Super Admin'` / `'ACTIVE'` defaults on missing user row (`''` / `'UNKNOWN'`), fixed `audit_logs.resource_id` `$5::text` cast, replaced inline event strings with `SUPERADMIN_NAVIGATION_SHELL_EVENTS`, added `, a.id DESC` tie-breakers + `Promise.all` parallel reads, and mapped PG `23505->409` / `22P02,23503,23514->400`.
  - Expanded unit test and added live read-only PG integration test `navigation-shell-tests/integration/superadmin-navigation-shell-pg-readonly.integration.test.ts`.
- **Follow-ups (outside Unit 23 scope):**
  - Live DB has `0` rows in `superadmin_navigation_shell_{preferences,alerts,alert_reads}`; applied migration `1796479600027` `down()` lacks lock-before-emptiness guard (applied migration not rewritten).
  - Host follow-ups: register `NAVIGATION.SHELL.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 24 (`backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `64/64 PASS` (`COMPILED_UNIT_EXIT=0`: `36/36` compiled `use-cases` 5 + `read` 10 + `write` 21; `ALL_MJS_EXIT=0`: `28/28` `activation` 5 + `command-composition` 3 + `http-boundary` 4 + `projection-regression` 6 + `runtime-binding` 4 + `schema` 2 + `search.repository` 4; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` + `ROLLBACK`; `library_os_master` has `5` active plans / `5` total plans)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=60`, `NON_TEST_SOURCE_TS=36` (`nonTestNonMigTs=34`, Rule 0I mega-module note `>25`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`5`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `4 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Replaced raw numeric HTTP status literals (`201/400/401/403/409/200/404`) with `HttpStatus.*` enum in `superadmin-plans-pricing-catalog-command.controller.ts`, `superadmin-plans-pricing-catalog-query.controller.ts`, and `superadmin-plans-pricing-catalog-activation.service.ts` (Rule 9).
  - Added complete OpenAPI decorators (`@ApiHeader` for `Idempotency-Key`/`If-Match`, `@ApiParam` for `id`, `@ApiQuery` for `page`/`limit`/`format`) on both controllers (Rule 12/116).
  - Added backward-compatible `messageKey?: string` support in `SuperadminPlansPricingCatalogException` and wired locale keys in `PricingPlanNotFoundException`, `PricingPlanVersionConflictException`, `plan-create.service.ts`, and `plan-update.service.ts`.
  - Populated all 4 empty locale JSON files in `pricing-catalog-locales/{en,hi}/` with exact EN/HI key parity (`errors=8`, `messages=5`, Roman Hinglish, zero Devanagari).
  - Aligned `SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS`, `plan-create/update` JSDoc, `contracts/required-core-contracts.json` (removed duplicate legacy keys, `offlineTestable: true`, actual `7/7` host contracts), `AI_REPAIR_SCOPE.md`, and `plans-pricing-catalog-backend-contract.md` with actual host-registered emitted events (`PLANS.PRICING_PLAN.CREATED`, `PLANS.PRICING_PLAN.UPDATED` in `src/core/event-registry.constants.ts`).
  - Added live read-only PostgreSQL integration test `pricing-catalog-tests/integration/superadmin-plans-pricing-catalog-pg-readonly.integration.test.ts` testing `SuperadminPlansPricingCatalogReadRepository` (`list`, `listPage`, `find`) and `SuperadminPlansPricingCatalogSearchRepository` (`searchPage`).
- **Follow-ups (outside Unit 24 scope):**
  - Rule 82A contract gaps (read-only frontend comparison): `frontend/api.ts` accepts filter/sort query params while `parsePlanReadProjection` currently allowlists only `page,limit,format` (even though `SuperadminPlansPricingCatalogSearchRepository` exists locally); `updatePricingPlan` types `Partial<>` while backend `PUT` enforces strict 22-field full replacement.
  - Rule 0I: `nonTestTs=36 > 25` due to dual legacy + activated layers on single `superadmin_saas_plans` table (documented, not unsafe-split).
  - Minor: `search.repository.ts` uses unescaped `%search%` (matches existing `search.repository.test.mjs` assertion); `runtime-binding.test.mjs` imports 1 sibling `ReferenceRepository` from `backend/dist/`; disposable DDL write test requires empty `library_test_*` DB.
  - Host follow-ups: `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 25 (`backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled + source):** `70/70 PASS` (`COMPILED_UNIT`: `39/39` `use-cases` 5 + `read` 10 + `write` 21 + `search.repository` 3; `COND_SRC_EXIT=0`: `5/5` `promotion-redemption-conditional`; `ALL_MJS_EXIT=0`: `26/26` `activation` 5 + `command-composition` 3 + `http-boundary` 3 + `invoice-quote` 3 + `quote` 6 + `runtime-binding` 4 + `schema` 2; plus `FORMAT_CHECK=PASS 5/5`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` + `ROLLBACK`; `library_os_master` has `superadmin_saas_promotions: 4 active / 4 total` and `superadmin_plans_promotion_redemptions: exists, 0 rows`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=70`, `NON_TEST_SOURCE_TS=44` (`nonTestNonMigTs=41`, Rule 0I `>25` note), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`5`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`27 ✅`, `0 ❌`, `6 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Fixed `?format=json` leak and missing strict allowlist in `promotions-controllers/superadmin-plans-promotions-http.boundary.ts` (now strictly allows `format: 'json' | 'rag'`, `page`, `limit`; rejects getters, prototype keys, arrays, and unknown params with `400`).
  - Hardened `promotions-repositories/superadmin-plans-promotions-search.repository.ts`: replaced silent `sortBy`/`sortOrder` fallbacks with strict `Object.hasOwn(SORT_COLUMN_MAP, sortBy)` allowlist, strict own-key/prototype/getter rejection, `search.trim().length <= 100`, boolean `active`, enum `discountKind` (`FIXED`/`PERCENT`), `BigInt(rawTotal) <= MAX_SAFE_INTEGER`, row-count consistency, and duplicate-ID checks. Added `promotions-tests/unit/superadmin-plans-promotions-search.repository.test.ts` (`3/3 PASS`).
  - Replaced raw numeric HTTP status literals (`201/200/400/401/403/404/409`) with `HttpStatus.*` enum in `superadmin-plans-promotions-command.controller.ts`, `superadmin-plans-promotions-query.controller.ts`, and `superadmin-plans-promotions-activation.service.ts` (Rule 9).
  - Added complete OpenAPI decorators (`@ApiHeader` for `Idempotency-Key`/`If-Match`, `@ApiParam` for `id`, `@ApiQuery` for `page`/`limit`/`format`) on both controllers.
  - Added backward-compatible `messageKey?: string` support in `SuperadminPlansPromotionsException` and wired locale keys in `PromotionNotFoundException`, `PromotionVersionConflictException`, `promotion-create.service.ts`, and `promotion-update.service.ts`.
  - Populated all 4 empty locale JSON files in `promotions-locales/{en,hi}/` with exact EN/HI key parity (`errors=8`, `messages=5`, Roman Hinglish, zero Devanagari).
  - Cleaned `contracts/required-core-contracts.json` (removed duplicate legacy keys, `7/7` actual host contracts, `emittedEvents` aligned to registered `PLANS.PROMOTION.CREATED`/`PLANS.PROMOTION.UPDATED`, `offlineTestable: true`), updated `events.constants.ts` comment, `AI_REPAIR_SCOPE.md`, and `plans-promotions-backend-contract.md`.
  - Added live read-only PostgreSQL integration test `promotions-tests/integration/superadmin-plans-promotions-pg-readonly.integration.test.ts` (verifies `read.repository`, hardened `search.repository`, and `superadmin_plans_promotion_redemptions` table).
- **Follow-ups (outside Unit 25 scope):**
  - Rule 0I: `nonTestTs=44 > 25` (`nonTestNonMigTs=41`) with 2 tables (`superadmin_saas_promotions` + write-blocked candidate `superadmin_plans_promotion_redemptions` + quote/redemption services); potential split is a product/architecture decision.
  - Rule 82A parity: frontend `api.ts` passes filter/sort params and `updatePromotion` types `Partial<>`, while backend `list` currently allowlists only `page,limit,format` and `PUT` enforces strict full replacement; `?format=rag` returns JSON envelope (`X-Content-Format: rag-markdown`, `data: markdown`) rather than raw `text/markdown`.
  - `class-validator`/`class-transformer` not installed in `backend/package.json` (Zod used); disposable DDL write test requires empty `library_test_*` DB.
  - Host follow-ups: `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 26 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`, `use-cases.test.ts`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_active_sessions_records` exists with `0` rows, all 11 relational columns verified)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=27`, `NON_TEST_SOURCE_TS=15` (`nonTestNonMigTs=13`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`4`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 342L `active-sessions-repositories/superadmin-security-active-sessions-read.repository.ts` cleanly under Rule 75 into `superadmin-security-active-sessions-helpers.ts` and slim `superadmin-security-active-sessions-read.repository.ts` (`<=200L`).
  - **Bug fix (Rule 22/28):** Moved `authContext?.invalidateSession(...)` and `authContext?.invalidateAllSessions()` **outside/after** `ds.transaction(...)` commits in `revokeSessionAsync` and `revokeAllAsync` so rolled-back mutations never wipe session cache.
  - Added `$5::text` cast on `audit_logs.resource_id`, deterministic `, session_id ASC` tie-breaker on `ORDER BY updated_at DESC`, `Promise.all` for counts + total queries, and `mapActiveSessionPgError` (`23505->409`, `22P02/23503/23514->400`).
  - Bound `SuperadminResponseInterceptor` on both controllers, replaced raw numeric HTTP statuses with `HttpStatus.*` enum, added OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery` decorators, and enforced strict `?format=json|rag` validation calling new PII-masked `mapActiveSessionsToRagMarkdown` (IP octets masked).
  - Created missing required artifacts: `active-sessions-constants/{constants,events.constants}.ts`, `active-sessions-dto/superadmin-security-active-sessions-query.dto.ts` (with `page.max(10000)` DoS bound), `active-sessions-mappers/superadmin-security-active-sessions-rag.mapper.ts`, `contracts/core-contracts.stub.ts`, 8-state mock fixture `active-sessions-tests/fixtures/superadmin-security-active-sessions-mock-scenarios.ts`, and live read-only PG test `active-sessions-tests/integration/superadmin-security-active-sessions-pg-readonly.integration.test.ts`.
  - Upgraded all 4 exception classes with `messageKey`, populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=8`, `messages=4`, zero Devanagari), cleaned `contracts/required-core-contracts.json` (`7/7` host contracts, `emittedEvents`, `offlineTestable: true`), and updated `AI_REPAIR_SCOPE.md` and `security-active-sessions-backend-contract.md`.
  - Expanded `use-cases.test.ts` (`6/6 PASS` covering `page > 10000`, post-TX invalidation rollback safety, RAG IP masking, PG error mapping, and 8-state mock catalog).
- **Follow-ups (outside Unit 26 scope):**
  - Live table `public.superadmin_security_active_sessions_records` has `0` rows; applied migration `1796600000013` spans 6 security tables (not rewritten).
  - `class-validator`/`class-transformer` not installed (Zod used); disposable DDL chain not run on shared user DB.
  - Host follow-ups: register `SECURITY.ACTIVE_SESSIONS.REVOKED` & `SECURITY.ACTIVE_SESSIONS.REVOKE_ALL` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 27 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`UNIT_EXIT=0`, `use-cases.test.ts`, 0 skipped; includes `class-validator` `validateSync` check, `page > 10000`, PG error map, RAG newline sanitization, 8-state mock catalog)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_audit_logs_records` exists with `0` rows, all 7 columns verified; note core `public.audit_logs` has `137` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=23`, `NON_TEST_SOURCE_TS=11` (`nonTestNonMigTs=10`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`2`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`26 ✅`, `0 ❌`, `3 ⚠️`, `6 —`)
- **Key fixes applied:**
  - Bound `SuperadminResponseInterceptor` on `SuperadminSecurityAuditLogsController`, replaced raw numeric HTTP status literals (`200/400/401/403/500`) with `HttpStatus.*` enum, added explicit return type and OpenAPI `@ApiQuery` decorators (`page`, `limit`, `operation`, `actorId`, `format`).
  - Hardened `superadmin-security-audit-logs.repository.ts`: added `page <= 10000` validation bound, deterministic `, id DESC` tie-breaker on `ORDER BY occurred_at DESC`, `Promise.all` parallel count + rows queries, and `mapAuditLogsPgError` (`22P02/23503/23514->400`).
  - Sanitized newlines and Markdown control characters in `superadmin-security-audit-logs-response.mapper.ts` RAG output (prevents log-line injection).
  - Converted Devanagari Hindi locale file to Roman Hinglish, added `messages.json` for both `en` & `hi` (`errors=8`, `messages=2`, zero Devanagari), and added `messageKey` to all 3 exception classes.
  - Created missing required artifacts: `audit-logs-constants/`, `audit-logs-types/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog `audit-logs-tests/fixtures/superadmin-security-audit-logs-mock-scenarios.ts`, and live read-only PG test `audit-logs-tests/integration/superadmin-security-audit-logs-pg-readonly.integration.test.ts`.
  - Cleaned `contracts/required-core-contracts.json` (`5/7` host contracts, `offlineTestable: true`), updated `AI_REPAIR_SCOPE.md` and `security-audit-logs-backend-contract.md`, and verified `class-validator` `^0.15.1` + `class-transformer` `^0.5.1` are installed in `backend/package.json`!
- **Follow-ups (outside Unit 27 scope):**
  - Data source note: `superadmin_security_audit_logs_records` has `0` rows while core `public.audit_logs` has `137` rows (product/owner decision required before re-pointing or syncing).
  - Correction note: `class-validator` (`^0.15.1`) and `class-transformer` (`^0.5.1`) **are** installed in `backend/package.json` (earlier Units 25/26 notes reflected outdated boilerplate docs).
  - Host follow-ups: `CoreApiExceptionFilter` sub-code passthrough, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 28 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `4/4` `conditional-schema.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_ip_firewall_records`: `2` rows, `public.superadmin_security_ip_rules`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=14`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`8`), `LOCALE_MSG_MATCH=true` (`4`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 306L `ip-firewall-repositories/superadmin-security-ip-firewall-read.repository.ts` cleanly under Rule 75 into `superadmin-security-ip-firewall-helpers.ts` and slim `superadmin-security-ip-firewall-read.repository.ts` (`<=200L`).
  - **Bug fix (P1 data/resurrection):** Replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` in `saveAsync` with `ON CONFLICT (id) DO NOTHING RETURNING id` throwing `409 Conflict` (`SuperadminSecurityIpFirewallConflictException`).
  - Fixed non-canonical 5-segment outbox event string (`superadmin.security.ip_firewall.*`) to Rule 50 canonical `SECURITY.IP_FIREWALL.CREATED` / `SECURITY.IP_FIREWALL.DELETED`, added `$5::text` cast on `audit_logs.resource_id`, `Promise.all` for counts queries, and `mapIpFirewallPgError` (`23505->409`, `22P02/23503/23514->400`).
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller + `HttpStatus.*` enum (`rawStatus=0`) + OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery`/`@ApiResponse(409)` + strict `?format=json|rag` calling new sanitized `mapIpFirewallRulesToRagMarkdown`.
  - Replaced raw `parsed.error.message` Zod JSON leak in `addRule` with safe human-readable issue summary; added `page.max(10000)` DoS bound in `ip-firewall-dto/`.
  - Created missing required artifacts: `ip-firewall-constants/`, `ip-firewall-dto/`, `ip-firewall-mappers/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog, and live read-only PG test.
  - Added `messageKey` to all 5 exception classes, populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=8`, `messages=4`, zero Devanagari), cleaned `contracts/required-core-contracts.json` (`6/7` host contracts, `emittedEvents`, `offlineTestable: true`), and updated `AI_REPAIR_SCOPE.md` and `security-ip-firewall-backend-contract.md`.
- **Follow-ups (outside Unit 28 scope):**
  - Dual table note: active `superadmin_security_ip_firewall_records` (`2` rows) vs candidate typed CIDR `superadmin_security_ip_rules` (`0` rows, write-blocked).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json` for optional future migration); disposable DDL write test not run on shared user DB.
  - Host follow-ups: register `SECURITY.IP_FIREWALL.CREATED` & `SECURITY.IP_FIREWALL.DELETED` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 29 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `7/7 PASS` (`UNIT_EXIT=0`: `3/3` `use-cases.test.ts`; `COND_EXIT=0`: `4/4` `conditional-schema.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_login_policy_records`: `1` row, `public.superadmin_security_login_policies`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=14`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`9`), `LOCALE_MSG_MATCH=true` (`5`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 483L `login-security-repositories/superadmin-security-login-security-read.repository.ts` cleanly under Rule 75 into `superadmin-security-login-security-helpers.ts` and slim `superadmin-security-login-security-read.repository.ts` (`<=200L`).
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getPolicy()` when no row exists — now strictly returns `404 NotFound` without mutating PostgreSQL or emitting audit/outbox on reads.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.security.login_security.*`) with Rule 50 canonical `SECURITY.LOGIN_SECURITY.UPDATED`, `SECURITY.LOGIN_SECURITY.ACCOUNT_UNLOCKED`, `SECURITY.LOGIN_SECURITY.RECOVERY_DISPATCHED`.
  - Added `$6::text` cast on `audit_logs.resource_id`, aligned `mapLoginPolicyRow` `inviteExpiryHours` default (`24`, matching service), added `Promise.all` for locked-account count + rows, `mapLoginSecurityPgError` (`23505->409`, `22P02/23503/23514->400`), `page.max(10000)` DoS bound, and safe Zod issue summary (no raw JSON dump).
  - Bound `SuperadminResponseInterceptor` on both controllers, replaced raw numeric HTTP statuses with `HttpStatus.*` enum, added OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery` decorators, and enforced strict `?format=json|rag` calling new sanitized `mapLoginPolicyToRagMarkdown`.
  - Created missing required artifacts: `login-security-constants/`, `login-security-types/`, `login-security-dto/`, `login-security-mappers/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog, and live read-only PG test; added `messageKey` to all 4 exceptions and populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=9`, `messages=5`, zero Devanagari); synced manifest/docs (`6/7` host contracts, `offlineTestable: true`).
- **Follow-ups (outside Unit 29 scope):**
  - Dual table note: active `superadmin_security_login_policy_records` (`1` row) vs candidate `superadmin_security_login_policies` (`0` rows, write-blocked).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); disposable DDL write test not run on shared user DB.
  - Host follow-ups: register `SECURITY.LOGIN_SECURITY.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 30 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `4/4` `conditional-schema.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_mfa_policy_records`: `1` row, `public.superadmin_security_mfa_policies`: `0` rows, core `public.user_mfa_enrollments`: `2` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=14`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`10`), `LOCALE_MSG_MATCH=true` (`6`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 501L `mfa-repositories/superadmin-security-mfa-read.repository.ts` cleanly under Rule 75 into `superadmin-security-mfa-helpers.ts` (`<=200L`) and slim `superadmin-security-mfa-read.repository.ts` (`<=200L`).
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getPolicy()` when `hasLiveDatabase()` is true — now strictly throws `404 NotFound` (`SECURITY.MFA.NOT_FOUND`) without mutating PostgreSQL or emitting audit/outbox on reads.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.security.mfa.*`) with Rule 50 canonical `SECURITY.MFA.UPDATED`, `SECURITY.MFA.RECOVERY_REGENERATED`, `SECURITY.MFA.TEST_AUTH_CHALLENGED`.
  - Added `$6::text` cast on `audit_logs.resource_id`, safe `try/catch` inside `parseStringArray`, `Promise.all` for enrollment count + rows queries, `mapMfaPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough), `page.max(10000)` DoS bound in `mfa-dto/`, and safe Zod issue summary (no raw JSON dump).
  - Bound `SuperadminResponseInterceptor` on both controllers (plus class-level `SuperadminIdempotencyInterceptor` on command controller), replaced raw numeric HTTP statuses with `HttpStatus.*` enum (`rawStatus=0`), added OpenAPI `@ApiHeader`/`@ApiParam`/`@ApiQuery`/`@ApiResponse` decorators, explicit return types, and strict `?format=json|rag` validation calling new sanitized `mapMfaPolicyToRagMarkdown`.
  - Created missing required artifacts: `mfa-constants/{constants,events.constants}.ts`, `mfa-types/`, `mfa-dto/`, `mfa-mappers/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog `mfa-tests/fixtures/superadmin-security-mfa-mock-scenarios.ts`, and live read-only PG test `mfa-tests/integration/superadmin-security-mfa-pg-readonly.integration.test.ts`; added `SuperadminSecurityMfaConflictException` + `messageKey` across all 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=10`, `messages=6`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 3 `emittedEvents`, `offlineTestable: true`, all 6 routes documented).
- **Follow-ups (outside Unit 30 scope):**
  - **P1 Security Decision (recovery codes):** Plaintext recovery codes are stored in JSONB and returned by `GET /recovery-codes` to preserve existing frontend contract (`generateCryptoRecoveryCodes` uses `randomBytes` with 32-char alphabet — zero modulo bias). Recommend hashing at rest + show-once on regenerate as a coordinated frontend/backend change.
  - Dual table note: active `superadmin_security_mfa_policy_records` (`1` row) vs candidate `superadmin_security_mfa_policies` (`0` rows, write-blocked) vs core `public.user_mfa_enrollments` (`2` rows, read-only reference).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); disposable DDL write test not run on shared user DB.
  - Host follow-ups: register `SECURITY.MFA.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 31 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `3/3 PASS` (`UNIT_EXIT=0`, `use-cases.test.ts`, 0 skipped; covers RAG sanitization, Rule 50 events, `$6::text`, PG error map, `class-validator` `validateSync`, 8-state mock catalog)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `active_sessions_records: 0`, `ip_firewall_records: 2`, `threats_records: 0`, `mfa_policy_records: 1`, `audit_logs_records: 0`, `users_directory_records: 9`, `libraries: 5`, `user_login_attempts: 148`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=25`, `NON_TEST_SOURCE_TS=13` (`nonTestNonMigTs=13`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`9`), `LOCALE_MSG_MATCH=true` (`5`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 463L `overview-repositories/superadmin-security-overview-read.repository.ts` cleanly under Rule 75 into `superadmin-security-overview-helpers.ts` (`<=200L`) and slim `superadmin-security-overview-read.repository.ts` (`<=200L`).
  - Replaced non-canonical 5-segment outbox event string (`superadmin.security.overview.*`) with Rule 50 canonical `SECURITY.OVERVIEW.ISOLATION_PROBE_EXECUTED` & `SECURITY.OVERVIEW.IMPERSONATION_STARTED`.
  - Added `$6::text` cast on `audit_logs.resource_id`, deterministic tie-breakers (`, id DESC` / `, id ASC`) on all 3 ordered queries, and `try/catch` + `mapOverviewPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough) across all 5 repository methods.
  - Bound `SuperadminResponseInterceptor` class-level and added missing `SuperadminIdempotencyInterceptor` on `POST /isolation-probe` (matching FE `Idempotency-Key` header!), added `@HttpCode(HttpStatus.OK/CREATED)`, replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added OpenAPI `@ApiHeader`/`@ApiResponse` decorators, explicit return types, and strict `?format=json|rag` calling sanitized `SuperadminSecurityOverviewRagMapper.toRagDocument`.
  - Created missing required artifacts: `overview-constants/{constants,events.constants}.ts`, `overview-types/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog, and live read-only PG test; added `SuperadminSecurityOverviewConflictException` + `messageKey` across 4 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=9`, `messages=5`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 2 `emittedEvents`, `offlineTestable: true`, all 5 routes documented).
- **Follow-ups (outside Unit 31 scope / preserved debt):**
  - `P0-OWN` sibling write debt: `POST /impersonation` writes directly to sibling table `public.superadmin_security_audit_logs_records` alongside core `public.audit_logs` + `public.outbox_events` (preserved for contract compatibility).
  - Permission note: `POST /isolation-probe` & `POST /impersonation` currently check `superadmin.security.overview.view` (no new permission string invented); both `POST` handlers live on `SuperadminSecurityOverviewQueryController` (preserving existing module wiring).
  - Host follow-ups: register `SECURITY.OVERVIEW.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 32 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `4/4` `conditional-schema.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_password_policy_records`: `1` row, `public.superadmin_security_password_policies`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=14`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`2`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`29 ✅`, `0 ❌`, `4 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 240L `password-policy-repositories/superadmin-security-password-policy-read.repository.ts` cleanly under Rule 75 into `superadmin-security-password-policy-helpers.ts` (`<=200L`) and slim `superadmin-security-password-policy-read.repository.ts` (`<=200L`).
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getPolicy()` when `hasLiveDatabase()` is true — now strictly returns `404 NotFound` (`SECURITY.PASSWORD_POLICY.NOT_FOUND`) without mutating PostgreSQL or emitting audit/outbox on reads.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.security.password_policy.*`) with Rule 50 canonical `SECURITY.PASSWORD_POLICY.UPDATED`.
  - Added `$5::text` cast on `audit_logs.resource_id`, aligned `mapPasswordPolicyRow` `length` default (`10` -> `12`, matching service constants), added `mapPasswordPolicyPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough), and replaced raw Zod `parsed.error.message` with safe issue summary.
  - Bound `SuperadminResponseInterceptor` on both controllers (plus class-level `SuperadminIdempotencyInterceptor` on command controller), replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added `@HttpCode(HttpStatus.OK)`, OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse(409)` decorators, explicit return types, and strict `?format=json|rag` calling new sanitized `mapPasswordPolicyToRagMarkdown`.
  - Created missing required artifacts: `password-policy-constants/{constants,events.constants}.ts`, `password-policy-types/`, `password-policy-dto/`, `password-policy-mappers/`, `contracts/core-contracts.stub.ts`, 8-state mock catalog, and live read-only PG test; added `SuperadminSecurityPasswordPolicyConflictException` + `messageKey` across 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=7`, `messages=2`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 1 `emittedEvents`, `offlineTestable: true`).
- **Follow-ups (outside Unit 32 scope):**
  - Dual table note: active `superadmin_security_password_policy_records` (`1` row) vs candidate write-blocked `superadmin_security_password_policies` (`0` rows).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); disposable DDL write test not run on shared user DB.
  - Host follow-ups: register `SECURITY.PASSWORD_POLICY.UPDATED` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 33 (`backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `4/4` `conditional-schema.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_security_threats_records`: `0` rows; conditional table `superadmin_security_threat_records` not yet created)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=29`, `NON_TEST_SOURCE_TS=16` (`nonTestNonMigTs=14`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`9`), `LOCALE_MSG_MATCH=true` (`3`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`29 ✅`, `0 ❌`, `4 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 389L `threats-repositories/superadmin-security-threats-read.repository.ts` cleanly under Rule 75 into `superadmin-security-threats-helpers.ts` (`<=200L`) and slim `superadmin-security-threats-read.repository.ts` (`<=200L`).
  - **P0/P1 Security fix (Rule 39):** Removed all 4 raw `error.message` SQL error leaks in `read.repository.ts` — replaced with `mapThreatsPgError` (safe public messages + `23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough).
  - **P1 Resurrection fix:** Replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` in `saveAsync` with `ON CONFLICT (id) DO NOTHING RETURNING id` throwing `409 Conflict` (`SuperadminSecurityThreatsConflictException`).
  - Replaced non-canonical 5-segment outbox event string (`superadmin.security.threats.*`) with Rule 50 canonical `SECURITY.THREATS.REPORTED`, `SECURITY.THREATS.MITIGATED`, `SECURITY.THREATS.REOPENED`.
  - Added `$5::text` cast on `audit_logs.resource_id`, `escapeLikePattern` + `ESCAPE '\\'` on all 4 `ILIKE` search clauses, deterministic `, id DESC` tie-breaker on `ORDER BY detected_at DESC, updated_at DESC`, and `Promise.all` for filtered count + summary counts + rows.
  - Bound `SuperadminResponseInterceptor` on both controllers (plus class-level `SuperadminIdempotencyInterceptor` on command controller), replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added `@HttpCode(HttpStatus.CREATED/OK)`, OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse(409)` decorators, explicit return types, and strict `?format=json|rag` calling new sanitized IP-masked `mapSecurityThreatsToRagMarkdown`.
  - Created missing required artifacts: `threats-constants/{constants,events.constants}.ts`, `threats-dto/`, `threats-mappers/`, `contracts/core-contracts.stub.ts`, 22-section `security-threats-backend-feature.md`, 8-state mock catalog, and live read-only PG test; added `SuperadminSecurityThreatsConflictException` + `messageKey` across 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=9`, `messages=3`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 3 `emittedEvents`, `offlineTestable: true`, all 3 routes documented).
- **Follow-ups (outside Unit 33 scope):**
  - Dual table note: active `public.superadmin_security_threats_records` (`0` rows) vs conditional write-blocked `public.superadmin_security_threat_records` (singular, from `1796477400005`, not yet created in live DB).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); disposable DDL write test not run on shared user DB.
  - Host follow-ups: register `SECURITY.THREATS.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 34 (`backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `9/9 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `5/5` `branding-settings-conditional.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_settings_branding_records`: `1` row; conditional table `superadmin_settings_branding` not yet created)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=31`, `NON_TEST_SOURCE_TS=18` (`nonTestNonMigTs=15`, Rule 0I target `5–20`), `RULE75_ACTIVE_EXCEEDS=0` (applied historical migration `1796600000015` `335L>200` untouched per Rule 19), `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`2`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`27 ✅`, `0 ❌`, `6 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 236L `branding-repositories/superadmin-settings-branding-read.repository.ts` cleanly under Rule 75 into `superadmin-settings-branding-helpers.ts` (`<=200L`) and slim `superadmin-settings-branding-read.repository.ts` (`<=200L`).
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getBranding()` when `hasLiveDatabase()` is true — now strictly returns `404 NotFound` (`SETTINGS.BRANDING.NOT_FOUND`) without mutating PostgreSQL or emitting audit/outbox on reads.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.settings.branding.*`) with Rule 50 canonical `SETTINGS.BRANDING.UPDATED`.
  - Added `$5::text` cast on `audit_logs.resource_id`, removed hardcoded `{ actorId: 'system' }` fallback in `saveBrandingAsync`, added `mapBrandingPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough), and removed raw `parsed.error.message` fallback leak in `updateBranding`.
  - Bound `SuperadminResponseInterceptor` on both controllers (plus class-level `SuperadminIdempotencyInterceptor` on command controller), replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added `@HttpCode(HttpStatus.OK)`, OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse(409)` decorators, explicit return types, and strict `?format=json|rag` calling new sanitized `mapBrandingToRagMarkdown` (omits base64 `logoUrl` blob, outputs `Has Logo: true/false`).
  - Created missing required artifacts: `branding-constants/{constants,events.constants}.ts`, `branding-types/`, `branding-dto/`, `branding-mappers/`, `contracts/core-contracts.stub.ts`, 22-section `settings-branding-backend-feature.md`, 8-state mock catalog, and live read-only PG test; added `SuperadminSettingsBrandingConflictException` + `messageKey` across 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=7`, `messages=2`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 1 `emittedEvents`, `offlineTestable: true`).
- **Follow-ups (outside Unit 34 scope):**
  - **P1 Security note (SVG data URL):** `data:image/svg+xml;base64,...` is currently allowed to preserve frontend contract; recommend SVG sanitization or disallowing inline SVG data URLs in a coordinated FE/BE change.
  - Applied migration `1796600000015-SuperadminSettingsAndHealth-ConvertToRelational.ts` (`335L>200`) spans multiple tables historically and is left untouched per Rule 19.
  - Dual table note: active `public.superadmin_settings_branding_records` (`1` row) vs conditional write-blocked `public.superadmin_settings_branding` (not yet created in live DB).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); host gaps: `src/core/event-registry.constants.ts` registration for `SETTINGS.BRANDING.UPDATED`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 35 (`backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `9/9 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `5/5` `platform-settings-conditional.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_settings_general_records`: `1` row; conditional table `superadmin_settings_general` not yet created)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=30`, `NON_TEST_SOURCE_TS=17` (`nonTestNonMigTs=15`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`3`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 303L `read.repository.ts` and trimmed 325L `service.ts` cleanly under Rule 75 via `general-constants/`, `general-types/`, `general-dto/` (`<=150L`), and `general-repositories/superadmin-settings-general-helpers.ts` (`<=200L`); `rule75: []`.
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getGeneral()` when `hasLiveDatabase()` is true — now strictly returns `404 NotFound` (`SETTINGS.GENERAL.NOT_FOUND`) without mutating PostgreSQL or emitting audit/outbox on reads.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.settings.general.*`) with Rule 50 canonical `SETTINGS.GENERAL.UPDATED` & `SETTINGS.GENERAL.RESET`.
  - Wrapped `parseJsonObject` in safe `try/catch`, added `$5::text` cast on `audit_logs.resource_id`, removed hardcoded `{ actorId: 'system' }` fallback, added `mapGeneralPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough), and removed raw Zod `.message` fallback leaks.
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller, replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added `@HttpCode(HttpStatus.OK/CREATED)`, OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse(409/500)` decorators, explicit return types, and strict `?format=json|rag` calling new secret-free `mapGeneralSettingsToRagMarkdown` (excludes `emergencyBypassKey` & `supportPhone`).
  - Created missing required artifacts: `general-constants/{constants,events.constants}.ts`, `general-types/`, `general-dto/`, `general-mappers/`, `contracts/core-contracts.stub.ts`, 22-section `settings-general-backend-feature.md`, 8-state mock catalog, and live read-only PG test; added `SuperadminSettingsGeneralConflictException` + `messageKey` across 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=7`, `messages=3`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 2 `emittedEvents`, `offlineTestable: true`).
- **Follow-ups (outside Unit 35 scope):**
  - **P1 Security note:** `maintenance.emergencyBypassKey` is excluded from audit/outbox/RAG output, but remains stored inside `maintenance` JSONB and returned on `GET` to preserve FE contract; recommend encryption/masking in a coordinated FE/BE change.
  - Dual table note: active `public.superadmin_settings_general_records` (`1` row) vs conditional write-blocked `public.superadmin_settings_general` (not yet created in live DB).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); host gaps: `src/core/event-registry.constants.ts` registration for `SETTINGS.GENERAL.*`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 36 (`backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `9/9 PASS` (`UNIT_EXIT=0`: `4/4` `use-cases.test.ts`; `COND_EXIT=0`: `5/5` `library-configuration-default-conditional.test.ts`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `superadmin_settings_library_config_records`: `1` row, `superadmin_settings_library_configuration_defaults`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=30`, `NON_TEST_SOURCE_TS=17` (`nonTestNonMigTs=15`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERR_MATCH=true` (`7`), `LOCALE_MSG_MATCH=true` (`3`), `HI_DEVANAGARI=false`
- **Checklist summary:** `35` rows (`28 ✅`, `0 ❌`, `5 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 378L `read.repository.ts` cleanly under Rule 75 into `library-configuration-repositories/superadmin-settings-library-configuration-helpers.ts` (`<=200L`) and slim `read.repository.ts` (`<=200L`).
  - **Bug fix (P0/P1 HTTP semantics):** Removed DB auto-write side-effect on `GET getDefaults()` when `hasLiveDatabase()` is true — now strictly returns `404 NotFound` (`SETTINGS.LIBRARY_CONFIG.NOT_FOUND`) without mutating PostgreSQL or emitting audit/outbox on reads.
  - **Bug fix (dead ternary):** Fixed `checkNotificationReadinessAsync` `connected ? (hasSender ? 1 : 1) : 0` -> honest `connected && hasSender ? 1 : 0`.
  - Replaced non-canonical 5-segment outbox event string (`superadmin.settings.library_configuration.*`) with Rule 50 canonical `SETTINGS.LIBRARY_CONFIG.UPDATED`.
  - Added `$5::text` cast on `audit_logs.resource_id`, removed hardcoded `{ actorId: 'system' }` fallback, added `mapLibraryConfigPgError` (`23505->409`, `22P02/23503/23514->400`, `HttpException` passthrough), and removed raw Zod `.message` fallback leak.
  - Bound `SuperadminResponseInterceptor` on both controllers + class-level `SuperadminIdempotencyInterceptor` on command controller, replaced raw numeric HTTP statuses with `HttpStatus.*` (`rawStatus=0`), added `@HttpCode(HttpStatus.OK)`, OpenAPI `@ApiHeader`/`@ApiQuery`/`@ApiResponse(409)` decorators, explicit return types, and strict `?format=json|rag` calling new sanitized `mapLibraryConfigToRagMarkdown` (omits base64 `logoUrl`/`upiQrUrl` blobs & masks `upiId`).
  - Created missing required artifacts: `library-configuration-constants/{constants,events.constants}.ts`, `library-configuration-types/`, `library-configuration-dto/`, `library-configuration-mappers/`, `contracts/core-contracts.stub.ts`, 22-section `settings-library-configuration-backend-feature.md`, 8-state mock catalog, and live read-only PG test; added `SuperadminSettingsLibraryConfigurationConflictException` + `messageKey` across 5 exceptions; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=7`, `messages=3`, zero Devanagari); cleaned manifest/docs (`6/7` host contracts, 1 `emittedEvents`, `offlineTestable: true`, all 3 routes documented).
- **Follow-ups (outside Unit 36 scope):**
  - **P1 Security & Finance notes:** `data:image/svg+xml;base64,...` allowed to preserve FE contract (SVG XSS/CSP review pending); active `superadmin_settings_library_config_records` stores `penalty_per_day: numeric` whereas candidate write-blocked `superadmin_settings_library_configuration_defaults` uses `penalty_minor_per_day: bigint` (Rule 25 minor-unit alignment pending coordinated FE/BE migration).
  - DTO uses Zod schemas (`class-validator` `^0.15.1` is installed in `package.json`); host gaps: `src/core/event-registry.constants.ts` registration for `SETTINGS.LIBRARY_CONFIG.UPDATED`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 37 (`backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `4/4 PASS` (`UNIT_EXIT=0`, 0 skipped — includes `class-validator` `validateSync`, RAG PII masking, ID dedup, safe helpers, Rule 50 event check, 8-state catalog & controller RAG pass-through)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_subscriptions_overview_records`: `3` rows, `superadmin_saas_subscriptions`: `0` rows, `admin_whatsapp_logs`: `0` rows, `admin_whatsapp_templates`: `2` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=31`, `NON_TEST_SOURCE_TS=18` (`nonTestNonMigTs=18`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`15`), `LOCALE_MESSAGES_MATCH=true` (`4`)
- **Checklist summary:** `35` rows (`26 ✅`, `0 ❌`, `7 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 290L `active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts` into `superadmin-subscriptions-active-subscribers-read.helpers.ts` (`<=200L`) and slim repo (`<=200L`); `rule75: []`.
  - Pushed SQL filtering (`escapeLikePattern` + `ESCAPE '\\'`, status/plan/cycle, `LIMIT/OFFSET`) + `COUNT(*)` + summary read into PostgreSQL via `Promise.all` with deterministic `ORDER BY updated_at DESC, id DESC`; pushed overdue phone filter into SQL in `findOverdueWithPhoneAsync()`.
  - Removed hardcoded `'system'` actor fallback in `sendBulk()`, added `$4::text` cast on `audit_logs.resource_id`, added `mapActiveSubscribersPgError` (`22P02/23503->400`, `23505->409`, `HttpException` passthrough), and replaced raw Zod `.message` dumps with safe field-name error codes (`formatSafeValidationCode`).
  - Replaced non-canonical 5-segment outbox event (`superadmin.subscriptions.active_subscribers.whatsapp_dispatch`) with Rule 50 canonical `SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED`.
  - Deduplicated `subscriberIds` in `BulkWhatsappDispatchService`, added `page.max(10000)` ceiling, and added `class-validator` + `class-transformer` + OpenAPI decorators to DTOs (`page: number`, `limit: number` explicit typing).
  - Bound `SuperadminResponseInterceptor` on both controllers, fixed RAG double-wrap bug in `QueryController.list()`, replaced all raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), added `@ApiHeader('Idempotency-Key')`, `@ApiBody`, `@ApiQuery`, and masked `billingContact` (omitting raw `phone`/`email`) in `RagMapper`.
  - Created missing required artifacts: 22-section `subscriptions-active-subscribers-feature.md`, `active-subscribers-tests/fixtures/core-contracts.stub.ts`, 8-state mock catalog `superadmin-subscriptions-active-subscribers-mock-scenarios.ts`, live read-only PG test; populated all 4 EN/HI Roman Hinglish locale JSONs (`errors=15`, `messages=4`, zero Devanagari); cleaned `contracts/required-core-contracts.json` (removed duplicate legacy keys, added `emittedEvents` & `tableOwnershipDebt`) and updated `subscriptions-active-subscribers-backend-contract.md`.
- **Follow-ups (outside Unit 37 scope):**
  - **P0-OWN table read debt:** Reads sibling table `public.superadmin_subscriptions_overview_records` directly (zero sibling TS imports; preserved for live FE/DB parity; `superadmin_saas_subscriptions` currently has `0` rows).
  - **Finance/minor-unit note:** `mrr` is `numeric` in `superadmin_subscriptions_overview_records` vs `recurring_amount_minor: bigint` in `superadmin_saas_subscriptions`.
  - **Async delivery note:** Bulk WhatsApp dispatch records metadata only in `audit_logs` & `outbox_events` (no external provider send or `admin_whatsapp_logs` write; `bullmq` not installed).
  - Host gaps: register `SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 38 (`backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit & schema tests:** `5/5 PASS` (`UNIT_EXIT=0`, 0 skipped) + `2/2 PASS` (`SCHEMA_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `superadmin_subscriptions_overview_records`: `3`, `superadmin_subscriptions_overview_history`: `4`, `superadmin_saas_subscriptions`: `0`, `superadmin_saas_plans`: `5`, `superadmin_saas_promotions`: `4`, `superadmin_plans_promotion_redemptions`: `0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=57`, `NON_TEST_SOURCE_TS=41` (`nonTestNonMigTs=37`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`29`), `LOCALE_MESSAGES_MATCH=true` (`7`)
- **Checklist summary:** `35` rows (`25 ✅`, `0 ❌`, `8 ⚠️`, `2 —`)
- **Key fixes applied:**
  - Split 643L `overview-repositories/superadmin-subscriptions-overview-search.repository.ts` into `search.helpers.ts` (`<=200L`), `catalog.repository.ts` (`<=200L`), and slim `search.repository.ts` (`<=200L`); compacted `subscriptions-overview.module.ts` (`146L -> 73L <= 100L`); `rule75: []`.
  - **Bug fix (P0 soft-delete resurrection & lost update):** Replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with `ON CONFLICT (id) DO NOTHING RETURNING id` (`409` on duplicate) for creates and CAS `UPDATE ... WHERE id=$1 AND deleted_at IS NULL AND revision=$21 RETURNING id` (`409` on stale/deleted) for updates/actions; added optional `expectedRevision` to `ActionRequestSchema`.
  - **Bug fix (P0 fake fallback):** Removed fake 10% coupon discount fallback in `CreateService` when `validatePromotionAsync` is omitted — now fails closed (`PROMOTION_LOOKUP_UNAVAILABLE`).
  - Added `$5::text` cast on `audit_logs.resource_id`, `$3::text` on `outbox_events.event_type`, `try/catch` + `mapOverviewPgError` around `validatePromotionAsync()`, `escapeLikePattern` + `ESCAPE '\\'` + SQL pushdown + `Promise.all` in `list()`, and `, id DESC` tie-breakers across queries.
  - Replaced raw Zod `.message` leaks across 5 services with safe field codes (`formatSafeValidationCode`), added `autoRenewalEnabledCount`/`averageDiscountPercent` to `SuperadminSubscriptionsKpiSummary`, added `page.max(10000)` + `class-validator`/`class-transformer`/OpenAPI decorators on all 5 request DTOs.
  - Bound `SuperadminResponseInterceptor` on both controllers, fixed RAG double-wrap bug in `QueryController.list()`, guarded `amount` query against `NaN`, replaced raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), and added OpenAPI `@ApiHeader('Idempotency-Key')`/`@ApiBody`/`@ApiParam`/`@ApiQuery`.
  - Created missing required artifacts: 22-section `subscriptions-overview-feature.md`, `overview-tests/fixtures/core-contracts.stub.ts`, 8-state mock catalog, live read-only PG test; populated all 4 Roman Hinglish EN/HI locale JSONs (`errors=29`, `messages=7`, zero Devanagari); cleaned `required-core-contracts.json` and updated `backend-contract.md` (all 9 routes).
- **Follow-ups (outside Unit 38 scope):**
  - **Rule 0I note:** `nonTestNonMigTs=37 > 25` (1 primary `Subscription` aggregate + history + draft runtime; candidate future split if lifecycles diverge).
  - **P0-OWN read joins:** Read-only same-DB lookups against `superadmin_saas_plans`, `superadmin_saas_promotions`, `superadmin_plans_promotion_redemptions`.
  - **Finance/minor-unit note:** `superadmin_subscriptions_overview_records.mrr` is `numeric` vs `superadmin_saas_subscriptions.recurring_amount_minor: bigint`.
  - **Legacy `.mjs` tests:** `runtime.test.mjs` and `postgres.integration.test.mjs` import `backend/dist/...` directly without alias hook (`schema.test.mjs` passed `2/2`).
  - Host gaps: register `SUBSCRIPTIONS.SUBSCRIPTION.{ACTION_APPLIED,RENEWED,SUSPENDED,CANCELLED}` in `src/core/event-registry.constants.ts` (`CREATED`/`UPDATED` already registered), `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 39 (`backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit, conditional & metadata tests:** `3/3 PASS` (`UNIT_EXIT=0`, 0 skipped) + `6/6 PASS` (`COND_EXIT=0`: `4/4` conditional + `2/2` metadata, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `superadmin_support_tickets_records`: `4`, `superadmin_support_tickets`: `0`, `messages`/`attachments`/`escalations`/`support_access_grants`: `0`, `admin_support_tickets`: `6`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=34`, `NON_TEST_SOURCE_TS=19` (`nonTestNonMigTs=17`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`14`), `LOCALE_MESSAGES_MATCH=true` (`3`)
- **Checklist summary:** `35` rows (`26 ✅`, `0 ❌`, `6 ⚠️`, `3 —`)
- **Key fixes applied:**
  - Split 382L `tickets-repositories/superadmin-support-tickets-search.repository.ts` into `superadmin-support-tickets-search.helpers.ts` (`<=200L`) and slim repo (`<=200L`); `rule75: []`.
  - **Bug fix (P0 soft-delete resurrection):** Replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with `ON CONFLICT (id) DO NOTHING RETURNING id` (`409 Conflict`) on creates and `UPDATE ... WHERE id=$1 AND deleted_at IS NULL RETURNING id` (`404 NotFound`) on transitions.
  - Wrapped unguarded `JSON.parse` (`parseTicketJson`) in safe `try/catch`, added `escapeLikePattern` + `ESCAPE '\\'` to `ILIKE` search, parallelized `COUNT(*)` + summary + page via `Promise.all`, added `$5::text` & `$3::text` SQL casts, and added `mapSupportTicketsPgError`.
  - Replaced non-canonical 4-segment event (`superadmin.support.tickets.${operation}`) with Rule 50 canonical `SUPPORT.TICKET.CREATED` & `SUPPORT.TICKET.TRANSITIONED`.
  - Replaced raw Zod `issues[0].message` leaks with safe field codes (`formatSafeValidationCode`), added `page.max(10000)`, extracted pure PII-safe `buildSupportTicketsRagContext` mapper, and added `SuperadminSupportTicketsConflictException`.
  - Bound `SuperadminResponseInterceptor` on both controllers + `SuperadminIdempotencyInterceptor` on `CommandController`, replaced raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), guarded `page`/`limit` empty strings, and added OpenAPI decorators.
  - Created missing prescribed artifacts: `tickets-constants/`, `tickets-dto/` (with `class-validator`/`class-transformer`), `tickets-mappers/`, 22-section `support-tickets-feature.md`, `core-contracts.stub.ts`, 8-state mock catalog, live read-only PG test; populated 4 Roman Hinglish EN/HI locale JSONs (`errors=14`, `messages=3`, zero Devanagari); cleaned `required-core-contracts.json` and updated `backend-contract.md`.
- **Follow-ups (outside Unit 39 scope):**
  - Dual table note: active `public.superadmin_support_tickets_records` (`4` rows) vs conditional normalized tables (`0` rows).
  - Granular permission codes decision (currently role-guard enforced `SUPERADMIN`/`PLATFORM_ADMIN`).
  - Host gaps: register `SUPPORT.TICKET.{CREATED,TRANSITIONED}` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 40 (`backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit & contract tests:** `7/7 PASS` (`UNIT_EXIT=0`, 0 skipped) + `1/1 PASS` (`CONTRACT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.audit_logs`: `137` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=23`, `NON_TEST_SOURCE_TS=9` (`nonTestNonMigTs=9`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`4`), `LOCALE_MESSAGES_MATCH=true` (`2`)
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `3 ⚠️`, `8 —`)
- **Key fixes applied:**
  - **Bug fix (P0 error leak):** Removed raw `error.message` SQL interpolation from `SYSTEM_AUDIT_LOGS_QUERY_FAILED` in `store.repository.ts`; added PG `22P02 -> 400` mapping.
  - Added `escapeAuditLogLikePattern` + `ESCAPE '\\'` across all `ILIKE` search clauses, deterministic `, id DESC` tie-breaker on `ORDER BY occurred_at DESC, id DESC`, `Promise.all` parallelization of `COUNT(*)` + page query, and `page.max(10000)` bound in both DTO and repository.
  - Bound `SuperadminResponseInterceptor` on `SuperadminSystemAuditLogsController`, replaced raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), added OpenAPI `@ApiQuery` docs, and allowed `?format=json` alongside `?format=rag` in `SuperadminSystemAuditLogsFilterDto`.
  - Fixed type-import layering in `rag.mapper.ts` (imports from `audit-logs-types` instead of repository).
  - Converted Devanagari `hi/errors.json` to Roman Hinglish, populated empty `en/hi/messages.json` (`errors=4`, `messages=2`, zero Devanagari); created `audit-logs-constants/`, `core-contracts.stub.ts`, 8-state mock catalog, and live read-only PG test; cleaned `required-core-contracts.json` and updated `system-audit-logs-backend-contract.md`.
- **Follow-ups (outside Unit 40 scope):**
  - Read-only access to core host append-only table `public.audit_logs` (`137` rows; zero writes, zero sibling TS imports).
  - Host gaps: `CoreApiExceptionFilter` sub-code passthrough, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 43 (`backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `35/35 PASS` (`UNIT_EXIT=0`; `candidate`, `pending-read`, `review-preparation`, `review-preview`, `use-cases`)
- **Migration boundary tests (source):** `3/3 PASS` (`MIG_BOUNDARY_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding, locale & size scan:** `TOTAL_FILES=45`, `NON_TEST_SOURCE_TS=27`, `nonTestNonMigTs=25` (`<=25`), `rule75: []`, `badEnc: []`, `devanagari: []`, `mojibake: []`, `hygiene: []`, `rawStatus: []`, `siblingImports: []`, `LOCALE_ERRORS_MATCH=true (16) DEVANAGARI=false`, `LOCALE_MESSAGES_MATCH=true (4) DEVANAGARI=false`
- **Checklist totals (35 rows):** `27 ✅, 0 ❌, 5 ⚠️, 3 —`
- **Key fixes applied:**
  - Rule 75 split: 407L `search.repository.ts` -> pure `search.helpers.ts` (`172L`) + slim repo (`155L`); compacted `usage-quota-requests.module.ts` (`102L -> 75L`).
  - Concurrency / soft-delete safety (P0): replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with atomic conditional `UPDATE ... WHERE id = $1 AND deleted_at IS NULL AND UPPER(status) = 'PENDING' RETURNING id` (`404` missing vs `409 ALREADY_REVIEWED`).
  - SQL & error hygiene: `escapeQuotaLikePattern` + `ESCAPE '\\'`, `Promise.all` for `COUNT`/summary/page `SELECT`, `, id ASC` tie-breaker in `allAsync()`, SQL KPI pushdown `getKpisAsync()`, `$5::text` & `$3::text` casts, `mapQuotaRequestsPgError` (no raw `error.message` leaks, `22P02 -> 400`, `23505 -> 409`, `23503 -> 400`), fail-closed `normalizeAuditMeta` (removed `'SUPERADMIN'` fallback).
  - Rule 50 canonical event emission: `SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.APPROVED` / `.REJECTED` in `outbox_events`.
  - Services & DTOs: safe Zod field codes (no raw Zod message dumps), bounded `page` (`1..10000`) & `limit` (`1..100`), invalid `format` `400` guard, `class-validator`/`class-transformer` decorators on all 3 DTOs verified with `validateSync`, RAG single-line/pipe sanitization.
  - Controllers: `SuperadminResponseInterceptor` on both controllers, `HttpStatus.*` replacing numeric literals, `@ApiBody`/`@ApiParam`, safe prototype-filtered `mergeBodyWithRouteId` (route `:id` always overrides body `requestId`).
  - Locales/contracts/docs/tests: Roman Hinglish EN/HI locales populated (`16` errors + `4` messages, zero Devanagari), deduped `required-core-contracts.json`, created `contracts/core-contracts.stub.ts`, updated contract & 22-section feature docs, added live read-only PG test & expanded unit tests.
- **Open follow-ups (outside Unit 43 / unchanged applied migrations):**
  - Migration drift: live `public.superadmin_usage_quota_requests_records` (`0` rows) has typed columns while applied `1796479600011` defined `payload JSONB` (untouched per Rule 19).
  - Dual table: conditional normalized `public.superadmin_usage_quota_requests` (`0` rows, read-only via `PendingReadRepository`).
  - `src/core/event-registry.constants.ts`: register `USAGE.QUOTA_REQUEST.APPROVED` & `USAGE.QUOTA_REQUEST.REJECTED`.
  - Host gaps: `CoreApiExceptionFilter` sub-code passthrough, `superadmin-core-idempotency.interceptor.ts` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 44 (`backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`; live `superadmin_users_directory_records`: `9` rows, `users`: `38` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding, locale & size scan:** `TOTAL_FILES=42`, `NON_TEST_SOURCE_TS=29`, `nonTestNonMigTs=27` (`>25`), `rule75: []`, `badEnc: []`, `devanagari: []`, `mojibake: []`, `hygiene: []`, `rawStatus: []`, `siblingImports: []`, `LOCALE_ERRORS_MATCH=true (21) DEVANAGARI=false`, `LOCALE_MESSAGES_MATCH=true (7) DEVANAGARI=false`
- **Checklist totals (35 rows):** `28 ✅, 0 ❌, 5 ⚠️, 2 —`
- **Key fixes applied:**
  - Rule 75 split: 959L `search.repository.ts` -> `search.helpers.ts` (`140L`) + `provisioning.helpers.ts` (`191L`) + slim repo (`194L`); `rule75: []`.
  - Soft-delete resurrection & overwrite fix (P0): replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with `INSERT ... DO NOTHING RETURNING id` (`409`) on create and `UPDATE ... WHERE id=$1 AND deleted_at IS NULL RETURNING id` (`404`) on update/status; guarded `public.users` `ON CONFLICT (email) DO UPDATE` with `WHERE public.users.deleted_at IS NULL` (`409`).
  - Rule 28 post-commit cache invalidation: moved `authContext.invalidateUser()` outside `ds.transaction()` in `softDeleteByIdAsync()`.
  - Rule 50 canonical events: replaced hardcoded `superadmin.users.directory.*` strings in outbox & fixed `USER_CREATED` bug in `update()`/`updateStatus()` -> `USER_UPDATED`.
  - SQL & error hygiene: `escapeDirectoryLikePattern` + `ESCAPE '\\'` in `listAsync()` & `listLibrariesAsync()`, `Promise.all` reads, deterministic `ORDER BY ... id ASC` tie-breakers, `$N::text` casts, `mapDirectoryPgError` (no raw `error.message` leaks, `22P02->400`, `23505->409`, `23503->400`), fail-closed `normalizeAuditMeta` (removed `'SUPERADMIN'` fallback).
  - Services, DTOs, mappers & controllers: `.strict()` inline schemas, safe Zod field codes, deduped `userIds` in bulk WhatsApp dispatch, `sanitizeRagCell` in RAG mapper, `class-validator`/`class-transformer` decorators on all 4 DTOs (`page.max(10000)`), `SuperadminResponseInterceptor` on both controllers, `SuperadminIdempotencyInterceptor` on `PATCH :id` & `PATCH :id/status`, `HttpStatus.*`, `@ApiBody`/`@ApiParam`/`@ApiQuery`.
  - Locales/contracts/docs/tests: Roman Hinglish EN/HI locales populated (`21` errors + `7` messages, zero Devanagari), deduped `required-core-contracts.json`, updated 7-route contract & 22-section feature docs, expanded unit tests & added live read-only PG test.
- **Open follow-ups (outside Unit 44):**
  - P0-OWN: direct transactional writes to shared tables `public.users`, `public.roles`, `public.role_user_assignments`, `public.user_sessions`, `public.admin_staff`.
  - Rule 0I: `nonTestNonMigTs=27 > 25` (post-split helper count).
  - Permission note: `update`, `updateStatus`, `softDelete` enforce `superadmin.users.directory.create` (matching existing contract/tests) rather than `superadmin.users.directory.update`.
  - `src/core/event-registry.constants.ts`: register `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `IDENTITY.USER.DELETED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`.
  - Host gaps: `CoreApiExceptionFilter`, `superadmin-core-idempotency.interceptor.ts`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 41 (`backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `8/8 PASS` (`UNIT_EXIT=0`, 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_system_health_overview_records`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=27`, `NON_TEST_SOURCE_TS=14` (`nonTestNonMigTs=13`, Rule 0I target `5–20`), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`3`), `LOCALE_MESSAGES_MATCH=true` (`3`)
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `6 ⚠️`, `5 —`)
- **Key fixes applied:**
  - **Rule 75 splits:** Split 513L `service.ts` -> pure `health-overview-domain/superadmin-system-health-overview-telemetry.domain.ts` + slim `service.ts` (`<=300L`); split 272L `read.repository.ts` -> `health-overview-repositories/superadmin-system-health-overview-read.helpers.ts` + slim repo (`<=200L`); `rule75: []`.
  - **Bug fix (P0 prototype/key injection):** Added strict `ALLOWED_RUNTIME_CONTROL_KEYS` allowlist for `toggle_flag` (`400 Bad Request` on `__proto__` or unknown flag keys).
  - **Soft-delete & SQL hardening:** Added `WHERE deleted_at IS NULL` guard to `ON CONFLICT (id) DO UPDATE`, wrapped `JSON.parse` in safe `safeJsonParse`, added `$5::text` (`audit_logs.resource_id`) and `$3::text` (`outbox_events.event_type`) casts.
  - Replaced non-canonical 4-segment event (`superadmin.system.health.*`) with Rule 50 canonical `SYSTEM.HEALTH.DIAGNOSTICS_EXECUTED` & `SYSTEM.HEALTH.ACTION_EXECUTED`.
  - Bound `SuperadminResponseInterceptor` on controller + `SuperadminIdempotencyInterceptor` on `POST /diagnostics` & `POST /actions`, replaced raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), allowed `format: 'json'|'rag'`, and added OpenAPI `@ApiHeader('Idempotency-Key')`/`@ApiQuery` decorators.
  - Converted Devanagari `hi/errors.json` to Roman Hinglish, populated empty `en/hi/messages.json` (`errors=3`, `messages=3`, zero Devanagari); created `health-overview-constants/`, `core-contracts.stub.ts`, 8-state mock catalog, live read-only PG test; cleaned `required-core-contracts.json` and updated `backend-contract.md` (all 3 routes).
- **Follow-ups (outside Unit 41 scope):**
  - Static baseline strings (`'99.98%'`/`'99.95%'`) & `DEFAULT_DEPLOYMENTS` fallback when `superadmin_system_health_overview_records` has `0` rows.
  - `POST /diagnostics` & `POST /actions` check `superadmin.system.health.view` (dedicated mutate permission decision pending).
  - Host gaps: register `SYSTEM.HEALTH.{DIAGNOSTICS_EXECUTED,ACTION_EXECUTED}` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 42 (`backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests:** `29/29 PASS` (`UNIT_EXIT=0`: `metric`, `plan-limit-read`, `read`, `use-cases`; 0 skipped)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`, `BEGIN READ ONLY` + `ROLLBACK`; `public.superadmin_usage_overview_records`: `0` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding & size scan:** `TOTAL_FILES=42`, `NON_TEST_SOURCE_TS=24` (`nonTestNonMigTs=23`, under `25` split ceiling), `RULE75_EXCEEDS=0`, `BAD_ENC=0`, `MOJIBAKE_HITS=0`, `DEVANAGARI_HITS=0`, `HYGIENE_HITS=0`, `rawStatus=0`, `siblingImports=0`, `LOCALE_ERRORS_MATCH=true` (`9`), `LOCALE_MESSAGES_MATCH=true` (`4`)
- **Checklist summary:** `35` rows (`24 ✅`, `0 ❌`, `3 ⚠️`, `8 —`)
- **Key fixes applied:**
  - Split 201L `overview-repositories/superadmin-usage-overview-search.repository.ts` into `superadmin-usage-overview-search.helpers.ts` (`<=150L`) and slim repo (`<=120L`); `rule75: []`.
  - **Bug fix (P0 error leaks):** Removed 3 raw `error.message` SQL leaks in `search.repository.ts` via `mapUsagePgError` (`22P02 -> 400`, static `'USAGE.OVERVIEW.QUERY_FAILED'`).
  - Added `escapeUsageLikePattern` + `ESCAPE '\\'` on both `search` and `planTier` `ILIKE` clauses, deterministic `, id ASC` tie-breaker on `allAsync()`, and `Promise.all` parallelization of `COUNT(*)` + page query.
  - Replaced raw Zod `.message` leak in `UsageListQueryService` with safe field codes (`formatSafeValidationCode`), added `page.max(10000)` + `class-validator`/`class-transformer`/OpenAPI decorators to `SuperadminUsageOverviewFilterDto`.
  - Bound `SuperadminResponseInterceptor` on `SuperadminUsageOverviewQueryController`, replaced raw numeric `@ApiResponse({ status })` with `HttpStatus.*` (`rawStatus=0`), and added OpenAPI `@ApiQuery`/`@ApiParam` decorators.
  - Populated all 4 Roman Hinglish EN/HI locale JSONs (`errors=9`, `messages=4`, zero Devanagari); added live read-only PG test; cleaned `required-core-contracts.json` and updated `usage-overview-backend-contract.md` (3 active routes).
- **Follow-ups (outside Unit 42 scope):**
  - Legacy `plan-limit-postgres.integration.test.mjs` requires a disposable DDL test database + alias hook (not executed against `library_os_master`).
  - Host gaps: `CoreApiExceptionFilter` sub-code passthrough, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 43 (`backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `35/35 PASS` (`UNIT_EXIT=0`; `candidate`, `pending-read`, `review-preparation`, `review-preview`, `use-cases`)
- **Migration boundary tests (source):** `3/3 PASS` (`MIG_BOUNDARY_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding, locale & size scan:** `TOTAL_FILES=45`, `NON_TEST_SOURCE_TS=27`, `nonTestNonMigTs=25` (`<=25`), `rule75: []`, `badEnc: []`, `devanagari: []`, `mojibake: []`, `hygiene: []`, `rawStatus: []`, `siblingImports: []`, `LOCALE_ERRORS_MATCH=true (16) DEVANAGARI=false`, `LOCALE_MESSAGES_MATCH=true (4) DEVANAGARI=false`
- **Checklist totals (35 rows):** `27 ✅, 0 ❌, 5 ⚠️, 3 —`
- **Key fixes applied:**
  - Rule 75 split: 407L `search.repository.ts` -> pure `search.helpers.ts` (`172L`) + slim repo (`155L`); compacted `usage-quota-requests.module.ts` (`102L -> 75L`).
  - Concurrency / soft-delete safety (P0): replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with atomic conditional `UPDATE ... WHERE id = $1 AND deleted_at IS NULL AND UPPER(status) = 'PENDING' RETURNING id` (`404` missing vs `409 ALREADY_REVIEWED`).
  - SQL & error hygiene: `escapeQuotaLikePattern` + `ESCAPE '\\'`, `Promise.all` for `COUNT`/summary/page `SELECT`, `, id ASC` tie-breaker in `allAsync()`, SQL KPI pushdown `getKpisAsync()`, `$5::text` & `$3::text` casts, `mapQuotaRequestsPgError` (no raw `error.message` leaks, `22P02 -> 400`, `23505 -> 409`, `23503 -> 400`), fail-closed `normalizeAuditMeta` (removed `'SUPERADMIN'` fallback).
  - Rule 50 canonical event emission: `SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.APPROVED` / `.REJECTED` in `outbox_events`.
  - Services & DTOs: safe Zod field codes (no raw Zod message dumps), bounded `page` (`1..10000`) & `limit` (`1..100`), invalid `format` `400` guard, `class-validator`/`class-transformer` decorators on all 3 DTOs verified with `validateSync`, RAG single-line/pipe sanitization.
  - Controllers: `SuperadminResponseInterceptor` on both controllers, `HttpStatus.*` replacing numeric literals, `@ApiBody`/`@ApiParam`, safe prototype-filtered `mergeBodyWithRouteId` (route `:id` always overrides body `requestId`).
  - Locales/contracts/docs/tests: Roman Hinglish EN/HI locales populated (`16` errors + `4` messages, zero Devanagari), deduped `required-core-contracts.json`, created `contracts/core-contracts.stub.ts`, updated contract & 22-section feature docs, added live read-only PG test & expanded unit tests.
- **Open follow-ups (outside Unit 43 / unchanged applied migrations):**
  - Migration drift: live `public.superadmin_usage_quota_requests_records` (`0` rows) has typed columns while applied `1796479600011` defined `payload JSONB` (untouched per Rule 19).
  - Dual table: conditional normalized `public.superadmin_usage_quota_requests` (`0` rows, read-only via `PendingReadRepository`).
  - `src/core/event-registry.constants.ts`: register `USAGE.QUOTA_REQUEST.APPROVED` & `USAGE.QUOTA_REQUEST.REJECTED`.
  - Host gaps: `CoreApiExceptionFilter` sub-code passthrough, `superadmin-core-idempotency.interceptor.ts` RAM fallback, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

## Unit 44 (`backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory`)
- **Date:** 2026-12-20
- **Fresh compile:** `TSC_EXIT=0` (strict, `NodeNext`, 0 errors)
- **Unit tests (freshly compiled):** `6/6 PASS` (`UNIT_EXIT=0`)
- **Live read-only PostgreSQL test:** `1/1 PASS` (`PG_EXIT=0`; live `superadmin_users_directory_records`: `9` rows, `users`: `38` rows)
- **SQL parity audit:** `3/3 PASS` (`SQL_PARITY_EXIT=0`)
- **Encoding, locale & size scan:** `TOTAL_FILES=42`, `NON_TEST_SOURCE_TS=29`, `nonTestNonMigTs=27` (`>25`), `rule75: []`, `badEnc: []`, `devanagari: []`, `mojibake: []`, `hygiene: []`, `rawStatus: []`, `siblingImports: []`, `LOCALE_ERRORS_MATCH=true (21) DEVANAGARI=false`, `LOCALE_MESSAGES_MATCH=true (7) DEVANAGARI=false`
- **Checklist totals (35 rows):** `28 ✅, 0 ❌, 5 ⚠️, 2 —`
- **Key fixes applied:**
  - Rule 75 split: 959L `search.repository.ts` -> `search.helpers.ts` (`140L`) + `provisioning.helpers.ts` (`191L`) + slim repo (`194L`); `rule75: []`.
  - Soft-delete resurrection & overwrite fix (P0): replaced `ON CONFLICT (id) DO UPDATE ... deleted_at = NULL` with `INSERT ... DO NOTHING RETURNING id` (`409`) on create and `UPDATE ... WHERE id=$1 AND deleted_at IS NULL RETURNING id` (`404`) on update/status; guarded `public.users` `ON CONFLICT (email) DO UPDATE` with `WHERE public.users.deleted_at IS NULL` (`409`).
  - Rule 28 post-commit cache invalidation: moved `authContext.invalidateUser()` outside `ds.transaction()` in `softDeleteByIdAsync()`.
  - Rule 50 canonical events: replaced hardcoded `superadmin.users.directory.*` strings in outbox & fixed `USER_CREATED` bug in `update()`/`updateStatus()` -> `USER_UPDATED`.
  - SQL & error hygiene: `escapeDirectoryLikePattern` + `ESCAPE '\\'` in `listAsync()` & `listLibrariesAsync()`, `Promise.all` reads, deterministic `ORDER BY ... id ASC` tie-breakers, `$N::text` casts, `mapDirectoryPgError` (no raw `error.message` leaks, `22P02->400`, `23505->409`, `23503->400`), fail-closed `normalizeAuditMeta` (removed `'SUPERADMIN'` fallback).
  - Services, DTOs, mappers & controllers: `.strict()` inline schemas, safe Zod field codes, deduped `userIds` in bulk WhatsApp dispatch, `sanitizeRagCell` in RAG mapper, `class-validator`/`class-transformer` decorators on all 4 DTOs (`page.max(10000)`), `SuperadminResponseInterceptor` on both controllers, `SuperadminIdempotencyInterceptor` on `PATCH :id` & `PATCH :id/status`, `HttpStatus.*`, `@ApiBody`/`@ApiParam`/`@ApiQuery`.
  - Locales/contracts/docs/tests: Roman Hinglish EN/HI locales populated (`21` errors + `7` messages, zero Devanagari), deduped `required-core-contracts.json`, updated 7-route contract & 22-section feature docs, expanded unit tests & added live read-only PG test.
- **Open follow-ups (outside Unit 44):**
  - P0-OWN: direct transactional writes to shared tables `public.users`, `public.roles`, `public.role_user_assignments`, `public.user_sessions`, `public.admin_staff`.
  - Rule 0I: `nonTestNonMigTs=27 > 25` (post-split helper count).
  - Permission note: `update`, `updateStatus`, `softDelete` enforce `superadmin.users.directory.create` (matching existing contract/tests) rather than `superadmin.users.directory.update`.
  - `src/core/event-registry.constants.ts`: register `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `IDENTITY.USER.DELETED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`.
  - Host gaps: `CoreApiExceptionFilter`, `superadmin-core-idempotency.interceptor.ts`, CI scanners (`eslint`/SAST/SCA/`gitleaks`), 3 pre-existing `src/core/database/` TS errors.

### Unit 01 Re-verification (2026-12-20)
- Fixed illing-reports-types/superadmin-analytics-billing-reports.types.ts (L -> 132L, Rule 75 clean) and converted both Devanagari HI locale JSONs (errors, messages) to Roman Hinglish with exact EN/HI key parity.
- Verified: TSC_EXIT=0, UNIT_EXIT=0 (9/9), PG_EXIT=0 (/1, --env-file=.env), SQL_PARITY_EXIT=0 (/3), ule75=[], adEnc=[], devanagari=[], awStatus=[], siblingImports=[], localeErrMatch=true (8), localeMsgMatch=true (3).
- Totals:  ✅, 0 ❌, 2 ⚠️, 2 —.

### Unit 02 Re-verification (2026-12-20)
- Fixed platform-reports-types/superadmin-analytics-platform-reports.types.ts (L -> 125L, Rule 75 clean) and converted both Devanagari HI locale JSONs (errors, messages) to Roman Hinglish with exact EN/HI key parity.
- Verified: TSC_EXIT=0, UNIT_EXIT=0 (8/8), PG_EXIT=0 (/1, --env-file=.env), SQL_PARITY_EXIT=0 (/3), ule75=[], adEnc=[], devanagari=[], awStatus=[], siblingImports=[], localeErrMatch=true (8), localeMsgMatch=true (3).
- Totals:  ✅, 0 ❌, 2 ⚠️, 3 —.

### Unit 03 Re-verification (2026-12-20)
- Fixed security-reports-types/superadmin-analytics-security-reports-types.ts (L -> 122L, Rule 75 clean).
- Verified: TSC_EXIT=0, UNIT_EXIT=0 (/6), PG_EXIT=0 (/1, --env-file=.env), SQL_PARITY_EXIT=0 (/3), ule75=[], adEnc=[], devanagari=[], awStatus=[], siblingImports=[].
- Totals:  ✅, 0 ❌, 2 ⚠️, 3 —.

## Host & Core Hardening Pass (Post-45/45 — Superadmin Completion)
- **Date:** 2026-12-20
- **Fixes applied:**
  1. `src/core/database/run-master-migrations.ts` (`L161`): narrowed `useStructuredResult === true` overload so `npm run typecheck:all` passes.
  2. `src/core/database/tests/typeorm-tenant-data-source.test.ts` (`L38, L43`): narrowed `DataSourceOptions` union cast for `.ssl` assertions.
  3. `src/core/event-registry.constants.ts`: preserved all `21` core `RESOURCE_CHANGE_EVENT_TYPES` untouched (dispatch compatibility) and registered all `115` real emitted `SUPERADMIN_DOMAIN_EVENT_TYPES` into frozen `EVENT_REGISTRY` (v1).
  4. `src/core/http/filters/core-api-exception.filter.ts`: preserved sanitized canonical `errorCode`, `messageKey`, and `validationErrors` (including `ValidationPipe` message arrays) without leaking SQL/stack/secrets.
  5. `src/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.ts` (`<=200L`): failed closed (`ForbiddenException` when `actorId` missing or absent/deleted in `public.users`, `ConflictException` when lock row missing, `ServiceUnavailableException` when `DataSource` missing in `NODE_ENV=production`). Added regression test in `superadmin-core-idempotency.interceptor.spec.ts`.
- **Fresh verification results:**
  - `npm run typecheck:all` (`tsc -p tsconfig.json --noEmit`) -> `TYPECHECK_ALL_EXIT=0` (**0 errors across entire repo**)
  - `npm run build` (`build:persistence` + `build:plans-host`) -> `BUILD_EXIT=0`
  - `npm run test:sql-parity` -> `SQL_PARITY_EXIT=0` (`3/3 PASS`)
  - `npm run db:migrate:list` -> `MIGRATE_LIST_EXIT=0` (`MASTER_RUNTIME_MIGRATIONS_COUNT=168`)
  - `npm run test:core-audit-change-evidence` -> `AUDIT_EV_EXIT=0` (`12/12 PASS`)
  - Host-fix compiled tests (`superadmin-core-idempotency.interceptor.spec.js`, `typeorm-tenant-data-source.test.js`, `verify-host-fixes.test.mjs`) -> `7/7 PASS` (`0 skipped`)
  - Core `dist` tests with `--import ./src/core/runtime/register-dist-alias.mjs`: `65/66 PASS` (only pre-existing legacy RS256 test assertion in `src/core/http/tests/core-platform-http.test.mjs:12` failed because `CorePlatformAccessTokenService` was intentionally unified to HS256 to match `SuperadminJwtAuthGuard` & `PublicAuthSignInService`).
- **Honest remaining items (outside safe code edits):**
  - `bullmq`, `eslint`, SAST, SCA, `gitleaks` not installed in `backend/package.json` (`Rule 77`).
  - Disposable DB DDL migration tests (`LIBRARY_TEST_ALLOW_DDL`) & live `frontend_superadmin` E2E run not executed on existing `library_os_master`.
  - `Rule 0I` multi-module splits (Units `05`, `10`, `18`, `19`, `44`) & cross-role `P0-OWN` cleanup remain architectural follow-ups.
  - Stale RS256 test assertion in `src/core/http/tests/core-platform-http.test.mjs:12` (do not revert HS256 auth).

## Final Remaining-Items Completion Pass (2026-12-20)
- **Additional fixes applied:**
  1. `src/core/http/tests/core-platform-http.test.mjs`: updated stale RS256 mock assertion (`L12`) to thoroughly verify the unified HS256 `CorePlatformAccessTokenService` (valid HS256, wrong secret, `RS256`/`alg:none`, `tokenType:'refresh'`, invalid UUIDs, expired/future `iat`, invalid `maxLifetimeSeconds`, missing `JWT_SECRET`).
  2. `package.json`: added `--import ./src/core/runtime/register-dist-alias.mjs` to 6 core `dist` test scripts (`test:core-idempotency-transaction`, `test:core-idempotency-response`, `test:core-idempotency-command`, `test:core-outbox-dlq`, `test:phase13-host-lifecycle`, `test:phase13-http-outbox`) so they pass directly via `npm run`.
- **Fresh verification results (100% pass across executed suites):**
  - `npm run test:core-idempotency-transaction` -> `10/10 PASS` (`EXIT=0`)
  - `npm run test:core-idempotency-response` -> `10/10 PASS` (`EXIT=0`)
  - `npm run test:core-idempotency-command` -> `14/14 PASS` (`EXIT=0`)
  - `npm run test:core-outbox-dlq` -> `14/14 PASS` (`EXIT=0`)
  - `npm run test:phase13-host-lifecycle` -> `11/11 PASS` (`EXIT=0`)
  - `npm run test:phase13-http-outbox` -> `20/20 PASS` (`EXIT=0`)
  - `npm run test:entity-coverage` -> `7/7 PASS` (`EXIT=0`)
  - `npm run test:entity-inventory` -> `6/6 PASS` (`EXIT=0`)
  - `npm run test:core-schema` -> `7/7 PASS` (`EXIT=0`)
  - `npm run test:sql-parity` -> `3/3 PASS` (`EXIT=0`)
  - `npm run test:master-migrations` -> `2/2 PASS` (`EXIT=0`, `168` unique migrations)
  - Live read-only PostgreSQL check (`library_os_master`, `BEGIN READ ONLY` + `ROLLBACK`): `173` base tables, `10/10` critical core tables present (`missingCoreTables=[]`), `public.migrations` count `167` vs `168` registered (`extraInDb=[]`). Pending migration: `SuperadminBranchesOverviewEnsureStateColumn1796600000030` (`ADD COLUMN IF NOT EXISTS "state" text` — column `public.branches.state` already exists as `text`; NOT auto-applied to `library_os_master` per no-DDL rule).
- **Explicitly NOT altered (needs separate user approval):**
  - `package.json` dependency installs (`bullmq`, `eslint`, SAST, SCA, `gitleaks` — `Rule 77`).
  - `npm run audit:wet-source` reports legacy pre-reorg module paths (e.g., `superadmin-import/import-migration`) plus `backend-admin` entries — requires separate `Rule 0I` split/manifest-update approval.
  - Running `npm run db:migrate` on `library_os_master` or disposable DB DDL (`LIBRARY_TEST_ALLOW_DDL`).
  - Auditing `backend-admin`, `backend-manager`, `backend-public-auth`.

## Deep Infrastructure & Outbox Completion Pass (2026-12-20)
- **Changes applied:**
  1. **Superadmin Domain Outbox Relay (Redis Streams + retry backoff + DLQ + optional consumer hook):**
     - Added `src/core/event-infrastructure/repositories/core-superadmin-domain-dispatch.repository.ts` (`FOR UPDATE SKIP LOCKED`, claims all `115` `SUPERADMIN_DOMAIN_EVENT_TYPES`, validates via `assertRegisteredEvent`, quarantines poison rows to `DEAD_LETTER`).
     - Added `src/core/event-infrastructure/services/core-superadmin-domain-outbox-dispatch.service.ts` (publishes to Redis Stream `<streamKey>:superadmin` with exponential backoff, terminal `DEAD_LETTER` at `maxAttempts`, safe post-commit consumer hook).
     - Added `src/core/event-infrastructure/tests/core-superadmin-domain-outbox-dispatch.test.mjs` (`3/3 PASS`) + wired `npm run test:core-superadmin-outbox`.
     - Wired `superadminWorker` into `src/main.ts` alongside `CoreResourceChangeOutboxWorker` with graceful shutdown (`Promise.all([worker?.stop(), superadminWorker?.stop()])`) and registered both files in `tsconfig.plans-host.json`.
  2. **Full backend `dist/` build:**
     - Added `tsconfig.build.json` extending `tsconfig.json` (`noEmit: false`, `outDir: "dist"`, `rewriteRelativeImportExtensions: true`, `noEmitOnError: true`) and `"build:all": "tsc -p tsconfig.build.json"` in `package.json`.
     - `npm run build:all` -> `BUILD_ALL_EXIT=0` (emits entire repo cleanly into `dist/`).
     - Fixed `test:phase8r-ledger-post-boundary` script path & dist alias loader -> `U05_POST_BOUNDARY=0` (`8/8 PASS`).
  3. **Canonical audit operation alignment:**
     - `superadmin-billing-outstanding-revenue-reports-write.repository.ts`: aligned `audit_logs.operation` with `SUPERADMIN_BILLING_OUTSTANDING_REPORTS_EVENTS.LATE_FEE_APPLIED` (`BILLING.LATE_FEE.APPLIED`).
- **Fresh verification results (`52/52 PASS`, `0 failed`, `0 skipped`):**
  - `npm run typecheck:all` -> `TYPECHECK_ALL_EXIT=0`
  - `npm run build:all` -> `BUILD_ALL_EXIT=0`
  - `npm run test:core-superadmin-outbox` -> `3/3 PASS` (`SA_OUTBOX=0`)
  - `npm run test:core-outbox-dlq` -> `14/14 PASS` (`CORE_OUTBOX=0`)
  - `npm run test:phase13-http-outbox` -> `20/20 PASS` (`HTTP_OUTBOX=0`)
  - `npm run test:sql-parity` -> `3/3 PASS` (`SQL_PARITY=0`)
  - `U05_POST_BOUNDARY` (`superadmin-accounting-financial-ledger-post-boundary.test.mjs`) -> `8/8 PASS` (`U05_POST_BOUNDARY=0`)
  - `SA_IDEM` (`dist/.../superadmin-core-idempotency.interceptor.spec.js`) -> `4/4 PASS` (`SA_IDEM=0`)
- **Explicit honest boundaries (NOT silently changed to prevent breaking routes/other roles):**
  - `audit:wet-source` (`310` total issues): `113` belong to `backend-admin`/`backend-manager`/`backend-public-auth` (outside superadmin scope), and `197` in `backend-superadmin` come from `database-architecture/data-architecture-registry.json` referencing pre-reorg module paths.
  - `Rule 0I` physical folder splits (Units `05`, `10`, `18`, `19`, `44`) require coordinated path moves across registries, module aggregators, and frontend-contract docs.
  - `fanOutToTenantNotifications` (`public.admin_notifications`) is intentionally retained until `backend-admin` adds a Redis Stream consumer subscribed to `superadmin:domain-events` for `COMMUNICATION.NOTIFICATION.DISPATCHED` (now unblocked by our new outbox relay!).
  - `bullmq` package was NOT installed because the repo's governed architecture already uses PostgreSQL transactional outbox + Redis Streams (`XADD`) in `src/main.ts`.

## Options 3 + 2 (Unit 18 Split) + 1 (Registry Alignment) Execution Pass (2026-12-20)
- **Option 3 — Pending Migration (`npm run db:migrate`):**
  - Applied `SuperadminBranchesOverviewEnsureStateColumn1796600000030` (`ALTER TABLE public."branches" ADD COLUMN IF NOT EXISTS "state" text`).
  - `DB_MIGRATE_EXIT=0`, live check confirmed `regCount=168`, `appliedCount=168`, `pending=[]`, `extraInDb=[]`.
- **Option 2 — `Rule 0I` Split of Unit 18 (`features-overview` -> `features-overview` + `Unit 46: features-tenant-overrides`):**
  - Moved `features-tenant-overrides.module.ts` + all 11 `tenant-overrides-*` folders into sibling `superadmin-features/features-tenant-overrides/`.
  - Split live PG integration test cleanly into separate `overview-tests/superadmin-features-overview-pg.integration.test.ts` and `tenant-overrides-tests/superadmin-features-tenant-overrides-pg.integration.test.ts` (zero cross-submodule imports).
  - Updated `superadmin-features.module.ts`, `src/core/database/master-runtime-migrations.registry.ts`, and all local imports.
  - Verified: `U18_SPLIT_TESTS_EXIT=0` (`51/51 PASS`, `0 skipped`, including both live read-only PG tests).
- **Option 1 — `database-architecture/data-architecture-registry.json` Alignment (superadmin only):**
  - Aligned `51` stale pre-reorg `backend-superadmin` paths (`missingCount=0`, unique 1:1 disk match).
  - Superadmin `audit:wet-source` drops: `197 -> 87` (`MISSING_OWNER_ENTITY: 28->0`, `UNREGISTERED_OR_MISPLACED_ENTITY: 28->0`, `CONDITIONAL_MIGRATION_PATH_MISMATCH: 25->0`, `MIGRATION_OWNER_MISMATCH: 114->85` — remaining 85 are applied multi-module `ConvertToRelational` runtime `*_records` tables without separate `@Entity` classes; `113` non-superadmin issues untouched).
- **Fresh Full Verification:**
  - `npm run typecheck:all` -> `TYPECHECK_ALL_EXIT=0`
  - `npm run build:all` -> `BUILD_ALL_EXIT=0`
  - `npm run test:sql-parity` -> `3/3 PASS`
  - `npm run test:entity-coverage` -> `7/7 PASS`
  - `npm run test:entity-inventory` -> `6/6 PASS`
  - `npm run test:core-schema` -> `7/7 PASS`
  - `npm run test:master-migrations` -> `2/2 PASS`
  - `audit-superadmin-final.mjs` -> `diskSubmodules=46`, `rule75Count=0`, `rawStatusCount=0`, `badEncCount=0`, `devLocalesCount=0`, `siblingImportsCount=0`.

## Strict 1:1 Parity Merge-Back (Unit 18 `features-overview`, 2026-12-20)
- **Reason:** Strict `1:1` AI-repair workflow (`frontend/.../superadmin_features/features_overview` <-> `backend/.../superadmin-features/features-overview`). Contains 2 lifecycles (not 3+), so keeping together avoids any new developer missing a second backend folder.
- **Changes:** Moved `features-tenant-overrides.module.ts` + all 11 `tenant-overrides-*` folders back into `features-overview/`, removed empty `features-tenant-overrides/` + stale `dist/` dir, patched `superadmin-features.module.ts`, `master-runtime-migrations.registry.ts`, `database-architecture/data-architecture-registry.json`, and local imports.
- **Fresh verification:** `TYPECHECK_ALL_EXIT=0`, `BUILD_ALL_EXIT=0`, `U18_TESTS_EXIT=0` (`51/51 PASS`, `0 skipped`, including both live read-only PG tests), `SQL_PARITY=0` (`3/3`), `ENT_COV=0` (`7/7`), `ENT_INV=0` (`6/6`), `CORE_SCHEMA=0` (`7/7`), `MASTER_MIG=0` (`2/2`, `168/168` applied), `audit-superadmin-final.mjs` -> `diskSubmodules=45`, `trackerDoneRows=45`, `trackerPendingRows=0`, `rule75Count=0`, `rawStatusCount=0`, `badEncCount=0`, `devLocalesCount=0`, `siblingImportsCount=0`.
