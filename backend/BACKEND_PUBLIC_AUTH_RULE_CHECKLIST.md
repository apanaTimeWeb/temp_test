# BACKEND PUBLIC-AUTH RULE CHECKLIST

Scope: `backend/src/backend-public-auth`
Stack: NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ
Governing Spec: `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` (v1.2.2)

## Scope Inventory (Y = 4 Unique Submodules, X = 4 Verified)

| Unit ID | Exact Path | Status |
|---|---|---|
| 1 | `backend/src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration` | Kaam poora hua |
| 2 | `backend/src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery` | Kaam poora hua |
| 3 | `backend/src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset` | Kaam poora hua |
| 4 | `backend/src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in` | Kaam poora hua |

**Next Pending Unit:** None — **4/4 submodules finished.**

---

## Unit 1 (`backend/src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration`) — Kaam poora hua

- **Unique Bugs Found & Fixed (16):**
  1. `AUTH.REGISTRATION.CREATED` missing from `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`) — stranded outbox rows forever.
  2. `public-auth-registration.constants.ts` duplicated `PUBLIC_AUTH_REGISTRATION_EVENTS` and used `'INTERNAL_ERROR'` instead of `'INTERNAL_SERVER_ERROR'`.
  3. `public-auth-registration.exceptions.ts` missing `messageKey` across exceptions and missing canonical `validationErrors[]` on validation exception (needed for host `CoreApiExceptionFilter`).
  4. `registration-locales/{en,hi}.json` missing `REGISTRATION_TRANSACTION_FAILED` key.
  5. `public-auth-http-exception.filter.ts` missing status categories (`408/422/502/504`), raw `errorCode` regex check, `messageKey` pass-through, and 5xx raw prose redaction.
  6. `public-auth-account-registration.service.ts` used blocking `scryptSync` (now async `crypto.scrypt`, exact `salt:hex` compatible with `auth-sign-in`).
  7. `validateInput` silently accepted whitespace-only `Idempotency-Key` and allowed `<b>A</b>` to bypass `minLength: 2` post-sanitization.
  8. `requestFingerprint` omitted password digest (reusing same key with changed password did not return `409`).
  9. Replay did not emit `X-Cache: IDEMPOTENCY_HIT` header (`Rule 103`).
  10. Concurrent duplicate `phone` registrations lacked serialization (no unique constraint on `users.phone` in `core/identity`) — fixed with deterministic sorted `pg_advisory_xact_lock`.
  11. Missing `SET LOCAL statement_timeout` inside registration transaction (`Rule 97`).
  12. `audit_logs.request_id` was not written (`Rule 14/30`); dead `PUBLIC_AUTH_SYSTEM_ACTOR_ID` fallback in `saveIdempotencyRecord` would violate `FK_idempotency_keys_users_actor_id`.
  13. Controller silently ignored mismatched `Idempotency-Key` vs `X-Idempotency-Key`, coalesced blank header away, and lacked `X-Request-Id` correlation / full Swagger status codes.
  14. Sub-module module file misnamed `auth-account-registration.module.ts` instead of `account-registration.module.ts` (`Rule 0H`); Postman collection used wrong `/api/v1/auth/signup` path with no sample body.
  15. `contracts/core-contracts.stub.ts` lacked `ApiFailure`, `ValidationErrorItem`, `BaseMasterEntity`, `MasterDataSource`, `PinoLogger`; `AI_REPAIR_SCOPE.md` missed Section 3; `docs` had stale `/api/v1/auth/signup` and thin sections (`13` vs `15` TS source files).
  16. Mock scenario `FORBIDDEN` returned `409` instead of `403`; DTOs missed `@Transform(trim)` and JSDoc; entity/domain/types/repos/mapper lacked full JSDoc/column comments.
- **Verification Results:**
  - `npx --no-install tsx --test ...public-auth-account-registration.test.ts`: `4/4 pass` (`exit 0`)
  - Disposable real **PostgreSQL 18** integration test (`tmp_pub_auth_reg_362cf807`, dropped cleanly): `PG_INTEGRATION_PASS=1` (`exit 0`) — migration chain, 13 columns, constraints ≤ 63B, replay, password-changed `409`, email/phone `409`, concurrent phone race (1 win + 1 `409`), `audit_logs.request_id`, `CoreAuthDomainDispatchRepository.claim()` non-poison `AUTH.REGISTRATION.CREATED`, nonempty `down()` guard.
  - `npm run test:sql-parity`: `3/3 pass` (`exit 0`)
  - `npm run test:core-outbox-dlq`: `14/14 pass` (`exit 0`)
  - `npx --no-install tsc -p tsconfig.json --noEmit`: `0 errors` (`exit 0`)
  - Static UTF-8/no-BOM/mojibake/imports/hygiene/Rule 75 scan: `0 issues` across `35` files
- **Deferred / Host-Only Notes:**
  - Rule 26 (`/api/v1` global prefix): Kept `POST /auth/signup` to preserve live `frontend/next.config.mjs` rewrite (`/api/auth/:path*` → `${backendUrl}/auth/:path*`). Documented as `ADR-002`.
  - Rule 103 error code: Kept `AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT` (frozen with frontend `PUBLIC_AUTH_REGISTRATION_ERROR_CODES`). Documented as `ADR-003`.
  - Rule 107 locale folder layout: Kept flat `registration-locales/{en,hi}.json` matching `backend-public-auth` convention. Documented as `ADR-005`.
  - Rule 90 external CLI tools (`eslint`, `gitleaks`, `semgrep`): Not installed locally (`DEFERRED_TO_HOST_RUNTIME` for CI).
  - External Python API E2E / Selenium / production DB: Out of scope (`Rule 113`).

---

## Unit 2 (`backend/src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`) — Kaam poora hua

- **Unique Bugs Found & Fixed (15):**
  1. Non-canonical phone whitespace in `requestFingerprint` and advisory lock key (`+91 9876543210` vs `+919876543210`) caused false `409` replays and concurrent double active OTP race. Fixed via canonical identity (`email` lowercased vs phone whitespace-stripped) + sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))`.
  2. `findUserIdentityMatch` lacked `$2 <> ''` guard against NULL/empty phone matching.
  3. `revokeActiveOtps` missed soft-delete predicate `deleted_at IS NULL` (`Rule 29`).
  4. Missing `SET LOCAL statement_timeout` inside transaction (`Rule 97`).
  5. `audit_logs.request_id` was not persisted (`Rule 14/30`).
  6. Duplicate `PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS` in constants file; `'INTERNAL_ERROR'` misaligned vs filter `'INTERNAL_SERVER_ERROR'`.
  7. Exceptions missed `messageKey` and canonical `validationErrors[]` (needed for host `CoreApiExceptionFilter`).
  8. `recovery-locales/{en,hi}.json` missed `PASSWORD_RECOVERY_TRANSACTION_FAILED`.
  9. Unexpected transaction failures threw `500` without structured server `Logger.error(...)` (no raw PII logged).
  10. Controller silently ignored mismatched `Idempotency-Key` vs `X-Idempotency-Key`, coalesced blank header away, missed `X-Request-Id` correlation, missed `X-Cache: IDEMPOTENCY_HIT` replay header, and missed Swagger `409/429/500/503`.
  11. Sub-module module file misnamed `auth-password-recovery.module.ts` instead of `password-recovery.module.ts` (`Rule 0H`).
  12. `contracts/core-contracts.stub.ts` lacked `ApiFailure`, `ValidationErrorItem`, `BaseMasterEntity`, `MasterDataSource`, `PinoLogger`; `AI_REPAIR_SCOPE.md` missed Sec 3.
  13. Postman collection used wrong `/api/v1/auth/forgot-password` path and lacked request body; docs had stale route and missing ADRs (`ADR-002..005`).
  14. Mock scenario `FORBIDDEN` returned `429` instead of `403`.
  15. DTOs, entity, domain, types, mapper, and repos lacked `@Transform(trim)` / column comments / full JSDoc (`Rules 46, 80, 115`).
- **Verification Results:**
  - `npx --no-install tsx --test ...public-auth-password-recovery.test.ts`: `3/3 pass` (`exit 0`)
  - Disposable real **PostgreSQL 18** integration test (`tmp_pub_auth_rec_d560d918`, dropped cleanly): `PG_INTEGRATION_PASS=1 COLS=13 ACTIVE_OTPS=1 CLAIMED_EVENT=AUTH.PASSWORD_RECOVERY.OTP_ISSUED` (`exit 0`) — full migration chain, constraints ≤ 63B, anti-enumeration `0` OTP rows for unknown user, phone whitespace replay, `409` on altered identity, concurrent spaced+unspaced phone race leaving `ACTIVE_OTPS=1`, `audit_logs.request_id`, non-poison outbox claim, nonempty `down()` guard.
  - `npm run test:sql-parity`: `3/3 pass` (`exit 0`)
  - `npx --no-install tsc -p tsconfig.json --noEmit`: `0 errors` (`exit 0`)
  - Static UTF-8/no-BOM/mojibake/imports/hygiene/Rule-75 scan: `0` real issues across `33` files (1 comment hit on `service.ts:152` verified false positive — not an import).
- **Deferred / Host-Only Notes:**
  - Rule 26 (`/api/v1` prefix): Kept `POST /auth/forgot-password` to match `frontend/next.config.mjs` rewrite (`/api/auth/:path*` → `${backendUrl}/auth/:path*`). (`ADR-002`).
  - Rule 103 unmatched-user idempotency: `public.idempotency_keys.actor_id` FK references `public.users(id)`, so unmatched identities cannot store rows without altering `core/idempotency`. (`ADR-003`).
  - Rule 90 external CLI tools (`eslint`, `gitleaks`, `semgrep`): Not installed locally (`DEFERRED_TO_HOST_RUNTIME`).

---

## Unit 3 (`backend/src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset`) — Kaam poora hua

- **Unique Bugs Found & Fixed (16):**
  1. Both `AUTH.PASSWORD_RESET.COMPLETED` and `AUTH.PASSWORD_RESET.SESSIONS_REVOKED` missing from `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`) — stranded outbox rows permanently.
  2. `findActiveOtpByDigest` (both branches), `consumeOtp`, and `incrementFailedOtpAttempts` missed soft-delete predicate `deleted_at IS NULL` (`Rule 29`).
  3. `findUserIdByIdentity` missed `$1 <> ''` and `$2 <> ''` NULL/empty phone guards.
  4. Non-canonical phone whitespace in `requestFingerprint` and omitted `sha256(newPassword)` caused false `409` on equivalent phones and missed `409` on password change with same key.
  5. Blocking `scryptSync` converted to async `crypto.scrypt` (`salt:hex` compatible with `auth-sign-in`).
  6. Missing `SET LOCAL statement_timeout` (`Rule 97`) and upgraded 32-bit `hashtext` lock to sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))`.
  7. Uncaught post-commit `authContext.invalidateUser()` error could return spurious `500` after password was already rotated — wrapped safely with `Logger.warn`.
  8. `audit_logs.request_id` was not persisted (`Rule 14/30`); unexpected DB errors lacked `Logger.error(...)` (no raw OTP/password/identity).
  9. Duplicate `PUBLIC_AUTH_PASSWORD_RESET_EVENTS` export in constants; `'INTERNAL_ERROR'` aligned to `'INTERNAL_SERVER_ERROR'`.
  10. Exceptions missed `messageKey` and canonical `validationErrors[]`; `reset-locales/{en,hi}.json` missed `PASSWORD_RESET_TRANSACTION_FAILED`.
  11. Controller silently ignored mismatched `Idempotency-Key`/`X-Idempotency-Key`, coalesced blank header away, missed `X-Request-Id`, `X-Cache: IDEMPOTENCY_HIT`, and Swagger `409/429/500/503`.
  12. Sub-module module file misnamed `auth-password-reset.module.ts` instead of `password-reset.module.ts` (`Rule 0H`).
  13. `contracts/required-core-contracts.json` omitted `CoreAuthorizationContextService` (`3/7` → `4/7`); `core-contracts.stub.ts` and `AI_REPAIR_SCOPE.md` Sec 3 completed.
  14. Postman collection used wrong `/api/v1/auth/reset-password` path and lacked request body; docs had stale route and missing ADRs (`ADR-002..004`).
  15. Mock scenario `FORBIDDEN` returned `401` instead of `403`.
  16. Optional `identity` missed `@Transform(trim)` and blank check; DTOs/domain/types/mapper/repos lacked complete JSDoc.
- **Verification Results:**
  - `npx --no-install tsx --test ...public-auth-password-reset.test.ts`: `2/2 pass` (`exit 0`)
  - Disposable real **PostgreSQL 18** integration test (`tmp_pub_auth_rst_9e3ba5fa`, dropped cleanly): `PG_INTEGRATION_PASS=1 CLAIMED=AUTH.PASSWORD_RESET.COMPLETED,AUTH.PASSWORD_RESET.SESSIONS_REVOKED SESSION_STATUS=REVOKED` (`exit 0`) — soft-deleted OTP rejected, failed attempt incremented, concurrent double-reset race yielded 1 win + 1 `401`, scrypt hash verified, session revoked, changed-password replay `409`, `audit_logs.request_id`, both outbox events claimed non-poison.
  - `npm run test:sql-parity`: `3/3 pass` (`exit 0`)
  - `npm run test:core-outbox-dlq`: `14/14 pass` (`exit 0`)
  - `npx --no-install tsc -p tsconfig.json --noEmit`: `0 errors` (`exit 0`)
  - Static scan: `STATIC_ISSUES=0 FILES_SCANNED=32` (`SUBMODULE_TS_SOURCE_FILES=13`)
- **Deferred / Host-Only Notes:**
  - Rule 26 (`/api/v1` prefix): Kept `POST /auth/reset-password` to match `frontend/next.config.mjs` rewrite. (`ADR-002`).
  - Rule 117 (`?format=rag`): `NOT_APPLICABLE` — command-only (`ADR-003`).
  - Rule 90 external CLI tools (`eslint`, `gitleaks`, `semgrep`): Not installed locally (`DEFERRED_TO_HOST_RUNTIME`).

---

## Unit 4 (`backend/src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in`) — Kaam poora hua

- **Unique Bugs Found & Fixed (16):**
  1. Both `AUTH.SIGN_IN.SESSION_REFRESHED` and `AUTH.SIGN_IN.SESSION_REVOKED` missing from `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`).
  2. Duplicate `PUBLIC_AUTH_SIGN_IN_EVENTS` export in `public-auth-sign-in.constants.ts`; `'INTERNAL_ERROR'` aligned to `'INTERNAL_SERVER_ERROR'`; added `PUBLIC_AUTH_SIGN_IN_TX_TIMEOUT_MS = 10_000`, `PUBLIC_AUTH_SIGN_IN_ANONYMOUS_AGGREGATE_ID`, and `PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS`.
  3. Rule 75 file-size violations split cleanly: `token.helper.ts` (`289L > 120L`) → 4 helpers (`config`, `password`, `session-pair`, `validation`) + trimmed `token.helper.ts` (`110L`); `read.repository.ts` (`238L > 200L`) → `read` (`132L`) + `session-read` (`113L`); `service.ts` (`313L > 300L`) → `255L`; `session-refresh.service.ts` → `258L`.
  4. Direct `process.env` reads eliminated from `token.helper.ts` (Rule 13); replaced with `ConfigService` via `readSignInRuntimeConfig()` (production fail-closed preserved and tested).
  5. Blocking `scryptSync` on login hot path converted to async `crypto.scrypt` (`salt:hex` compatible with `account-registration` and `password-reset`).
  6. `login()` omitted `isLibraryActive` check for non-superadmin users (suspended library admin/manager could still sign in) — now blocked with `403`.
  7. `login()` `requestFingerprint` omitted password digest (reusing same key with wrong password could replay a valid session) — now hashes `{ email, passwordDigest, role }`.
  8. Missing `SET LOCAL statement_timeout = 10000` (Rule 97) and sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))` across `login`, `refresh`, and `logout` (prevents concurrent brute-force lockout races & deadlocks).
  9. `authContext.warmAfterLogin()` ran inside DB transactions (Rule 8B) — moved post-commit with `try/catch` + `Logger.warn`.
  10. `AUTH.SIGN_IN.LOGIN_FAILED` outbox payload leaked raw `email` PII — scrubbed to `emailSha256`.
  11. `refresh()` reuse revocation and `logout()` lacked `AUTH.SIGN_IN.SESSION_REVOKED` outbox event, `audit_logs` records (`REFRESH_TOKEN_REUSED` / `SESSION_REVOKED`), `RETURNING` affected-row checks, and `Logger.warn` on failure; `SESSION_REFRESHED` lacked `audit_logs`; `insertAuditLog` missed `request_id`.
  12. Controller silently ignored mismatched `Idempotency-Key`/`X-Idempotency-Key`, coalesced blank headers, missed `X-Request-Id` / `X-Cache: IDEMPOTENCY_HIT`, and missed Swagger `409/429/500/503` on `refresh` (`500/503` on `login`, `400` on `logout`).
  13. Exceptions missed `messageKey` and canonical `validationErrors[]`; `sign-in-locales/{en,hi}.json` missed `SIGN_IN_TRANSACTION_FAILED`; DTOs missed `@Transform(trim)` on `email` and `refreshToken` (password untouched).
  14. Sub-module module file misnamed `auth-sign-in.module.ts` → `sign-in.module.ts` (Rule 0H) with `PublicAuthSignInSessionReadRepository` registered; `auth-sign-in.module.ts` import updated.
  15. `contracts/required-core-contracts.json` updated (`3/7` → `5/7` adding `CoreAuthorizationContextService` & `ConfigService`, all 4 emitted events); `core-contracts.stub.ts`, `AI_REPAIR_SCOPE.md`, `sign-in-backend-{feature,contract,forbidden}.md` (22 sections, `ADR-001..004`), domain docs, and `auth-sign-in-collection.json` (`/auth/login`, `/auth/refresh`, `/auth/logout` + sample bodies) updated.
  16. `mock-scenarios.ts` `ACTIVE` gained `accessToken`, `refreshToken`, `refreshExpiresAt`, `mustChangePassword` and `SERVER_500.errorCode` aligned to `AUTH.SIGN_IN.TRANSACTION_FAILED`; `sign-in.harness.ts`, `sign-in.seed.ts`, and `public-auth-sign-in.test.ts` updated.
- **Verification Results:**
  - `npx --no-install tsx --test ...public-auth-sign-in.test.ts`: `3/3 pass` (`exit 0`)
  - Disposable real **PostgreSQL 18** integration test (`tmp_pub_auth_sin_9cc279c1`, dropped cleanly): `PG_INTEGRATION_PASS=1 CLAIMED=AUTH.SIGN_IN.LOGIN_FAILED,AUTH.SIGN_IN.SESSION_CREATED,AUTH.SIGN_IN.SESSION_REFRESHED,AUTH.SIGN_IN.SESSION_REVOKED AUDIT_OPS=AUTH.SIGN_IN.REFRESH_TOKEN_REUSED,AUTH.SIGN_IN.SESSION_CREATED,AUTH.SIGN_IN.SESSION_REFRESHED,AUTH.SIGN_IN.SESSION_REVOKED` (`exit 0`)
  - `npm run test:sql-parity`: `3/3 pass` (`exit 0`)
  - `npm run test:core-outbox-dlq`: `14/14 pass` (`exit 0`)
  - `npx --no-install tsc -p tsconfig.json --noEmit`: `0 errors` (`exit 0`)
  - Static scan (`verify_unit4_static.mjs`): `0` real issues across `40` files (`public-auth-sign-in-config.helper.ts:47` JSDoc comment hit verified false positive; `SUBMODULE_TS_SOURCE_FILES=21`, all Rule 75 ceilings PASS)
- **Deferred / Host-Only Notes:**
  - Rule 26 (`/api/v1` prefix): Kept `@Controller('auth')` to match `frontend/next.config.mjs` rewrite (`/api/auth/:path*`). (`ADR-002`).
  - Rule 0I (`21` non-test TS source files): Slightly above 20 target, well below 25 hard-split gate; single cohesive auth-session lifecycle. (`ADR-003`).
  - Rule 90 external CLI tools (`eslint`, `gitleaks`, `semgrep`): Not installed locally (`DEFERRED_TO_HOST_RUNTIME`).

---

## Final Read-Only Cross-Scope Verification (`X = Y = 4`)
- All 4 `backend-public-auth` unit test suites (`npx --no-install tsx --test @specs`): **`12/12 pass` (`exit 0`)**
- Full read-only sweep (`verify_scope_readonly.mjs`): `147` files scanned — `bomCount: 0`, `encIssues: 0`, `relIssues: 0`, `sibIssues: 0`, `sizeIssues: 0`, `missingEvents: []` (8/8 `AUTH.*` events registered), `misnamedModules: []`
- Submodule non-test/non-contract TS source counts: `account-registration: 15`, `password-recovery: 15`, `password-reset: 13`, `sign-in: 20` (all inside Rule 0I `5–20` target!)
- `npm run test:sql-parity`: **`3/3 pass`**, `npm run test:core-idempotency-transaction`: **`10/10 pass`**, `npm run test:core-outbox-dlq`: **`14/14 pass`**, `tsc -p tsconfig.json --noEmit`: **`0 errors`**
- Note (Rule 113): Source + disposable local PostgreSQL 18 verification complete; external CI (`eslint`, `gitleaks`, `semgrep`), Python API E2E, Selenium, and live production runtime remain `DEFERRED_TO_HOST_RUNTIME`.

---

## ADR Closure Pass (`2026-12-21`)
- **ADR-002 (RESOLVED — Rule 26 `/api/v1`):** All 4 public-auth controllers now mount `@Controller(['api/v1/auth', 'auth'])` (matching `backend-admin` convention & `frontend/next.config.mjs` `/api/v1/:path*` + legacy `/api/auth/:path*` rewrites with zero FE break). All 4 Postman collections & feature docs updated.
- **sign-in ADR-003 (RESOLVED — Rule 0I `5–20` target):** Merged `config.helper.ts` + `password.helper.ts` into `sign-in-domain/public-auth-sign-in-runtime.helper.ts` (`94L <= 120L`), reducing `sign-in` non-test/non-contract TS files from `21` → **`20`**.
- **password-recovery ADR-003 (RESOLVED — Rule 103 anonymous idempotency):** Added forward additive migration `src/core/idempotency/migrations/master/1796600000060-CoreIdempotency-AllowAnonymousActor.ts` (registered in `master-runtime-migrations.registry.ts`, `CoreIdempotencyKeysEntity.actorId` nullable + partial unique index `UQ_idempotency_keys_anon_scope_endpoint_key`). Unmatched requests now persist `actor_id = NULL`, replay identically, and return `409` on changed identity. Verified on disposable PG18 (`ADR_RECOVERY_PG_PASS=1`, incl. partial unique index + rollback guard).
- **account-registration ADR-005 (RESOLVED — Rule 107 locale layout):** Migrated all 4 `backend-public-auth` submodules from flat `*-locales/{en,hi}.json` to `{submodule}-locales/{en,hi}/public-auth-{submodule}-{errors,messages}.json` (16 files, exact `backend-admin` Rule 107 structure, 100% EN/HI key parity).
- **account-registration ADR-003 (OPEN — Coordinated FE+BE Contract Change Required):** Frontend files (`public_auth_registration.constants.ts:20`, `public_auth_password_recovery.constants.ts:3`, `public_auth_password_reset.constants.ts:5`, `public_auth_sign_in.api.ts:23`) match ONLY `AUTH.{SUBMODULE}.IDEMPOTENCY_CONFLICT`. Changing backend alone to `IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` would break localized frontend `409` error messages (violating `Gate 3 #09`). Requires explicit coordinated FE+BE approval before renaming.


