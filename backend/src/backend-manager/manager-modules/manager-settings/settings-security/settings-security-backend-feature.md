# Manager settings-security Backend Feature Specification (22 Sections)

## 1. Module Identity & Ownership
- Role: `manager` • Domain: `manager-settings` • Submodule: `settings-security`
- Path: `backend/src/backend-manager/manager-modules/manager-settings/settings-security/`
- NestJS Module: `SettingsSecurityModule` (`settings-security.module.ts`)

## 2. Business Purpose
Manages branch manager security policy preferences (MFA, session timeout), fraud/audit alert overview, active session revocation, and scrypt-verified password rotation.

## 3. Actors & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard` (`ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`).
- Actor fields (`actorId`, `actorBranchId`, `actorRole`, `sessionId`, `requestId`) are extracted from verified JWT context.
- Mutations requiring a user identity (`changePassword`, `revokeSession`, `revokeOtherSessions`) reject missing/invalid actor IDs with `401 UNAUTHORIZED`.

## 4. Multi-Tenant & Branch Isolation
- `libraryId` is verified on all 5 routes (including `changePassword`).
- `resolveScopedSecurityBranch` rejects cross-branch `branchId` requests with `403 FORBIDDEN`.
- `assertSecurityBranchBelongsToLibrary` verifies explicit `branchId` against `public.branches` (`404` if missing).
- Session revocations scope updates by `user_id = $2::uuid`.

## 5. Complete Route Map (5/5)
- `GET /api/v1/manager/settings/security`
- `PATCH /api/v1/manager/settings/security`
- `PATCH /api/v1/manager/settings/security/password`
- `DELETE /api/v1/manager/settings/security/sessions/:sessionId`
- `POST /api/v1/manager/settings/security/sessions/revoke-others`

## 6. DTO & Password Validation
- Non-v4 `@IsUUID()` and `new ParseUUIDPipe()`.
- `sessionTimeoutMinutes`: integer `5..1440`.
- `ManagerChangePasswordSchema`: min 8 chars, max 128 chars, uppercase + digit, confirm match, distinct from current password.

## 7. Persistence & Live PostgreSQL Parity
- Tables: `public.admin_security_policies`, `public.admin_security_fraud_alerts`, `public.users`, `public.user_mfa_enrollments`, `public.user_sessions`, `public.user_login_attempts`, `public.role_user_assignments`, `public.roles`, `public.branches`, `public.libraries`, `public.audit_logs`, `public.outbox_events`.
- `revision = revision + 1` incremented on `admin_security_policies`, `user_sessions`, and `users` (`user_mfa_enrollments` has no `revision` column in live PG).
- Live enum checked: `admin_security_fraud_alerts_severity_enum (LOW_RISK, MEDIUM_RISK, HIGH_RISK)`.

## 8. Concurrency & Locking
- Policy updates, MFA enrollment updates, and password updates lock target rows with `SELECT ... FOR UPDATE` inside `ds.transaction()`.

## 9. Cryptographic Hygiene (P0 TOTP Fix)
- Removed hardcoded HMAC deterministic derivation (`smartlibrary-manager-totp-v1`) that allowed offline secret recomputation from `userId`.
- New MFA enrollments generate a random Base32 secret via `crypto.randomBytes(20)`.
- `GET` overview never invents a deterministic secret when `secret_ref` is absent.
- Password verification uses `scryptSync` + `timingSafeEqual`.

## 10. Post-Commit Cache Invalidation
- `CoreAuthorizationContextService.invalidateSession` and `invalidateUser` are executed strictly AFTER `ds.transaction()` commits (never before commit).

## 11. Audit Logging & Registered Outbox Events
- All 4 mutations write atomic redacted `public.audit_logs` (`$1..$11` + `NOW()`, `'SUCCESS'`) and registered `outbox_events`:
  - `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`
  - `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED`
  - `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`
  - `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`
- Raw passwords and TOTP secrets are NEVER logged or emitted.

## 12. Idempotency
- All 4 mutation endpoints apply `IdempotencyInterceptor` and declare `Idempotency-Key` Swagger header. (Shared `manager-core` interceptor caveats remain tracked externally.)

## 13. Error Handling & Localization
- Dotted `errorCode` (`MANAGER.SECURITY.*`): `400`, `401`, `403`, `404`, `409`, `503`, `500`.
- `runSecurityOp` maps PG `23505 -> 409`, `22P02/22001/23503 -> 400`.
- EN/HI Roman Hinglish locale JSONs maintain 1:1 parity (`7` error + `5` message keys, `0` Devanagari).

## 14. AI / RAG Deep Redaction
- `?format=rag` recursively scrubs `profile`, `twoFactor`, `activeSessions`, `loginHistory`, `secretKey`, `secretRef`, `qrPayload`, `ip`, `ipAddress`, `email`, `phone`, `managerName`, `libraryId`, and all secret keys while preserving the envelope (`format: 'rag'`).

## 15. Authenticated Overview Scope
- Authenticated manager JSON `GET /` continues returning `profile`, `twoFactor`, `activeSessions`, and `loginHistory` matching the frontend `ManagerSettingsSecurityApiSchema` contract.

## 16. File Decomposition & Hygiene
- Split `repository.ts` (`444L`) and `service.ts` (`254L`) into `types.ts`, `mapper.ts`, `guard.helper.ts`, `audit.helper.ts`, `read.repository.ts`, `repository.ts`, and `service.ts` (`over200=[]`).
- Zero `any`, zero `@ts-ignore`, zero `console.*`, zero `process.env`, zero barrels, zero sibling imports.

## 17. External Host Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json` with `offlineTestable: true`.

## 18. Security & Serialization
- Parameterized SQL only; constant-time password verification; redacted audit/outbox/RAG.

## 19. Observability & Correlation
- Propagates `requestId` from verified request context (or generated UUID) across responses, `audit_logs`, and `outbox_events`.

## 20. 8-State Mock Catalog & Harness
- `security-tests/fixtures/manager-settings-security-8states.fixture.ts`
- `security-tests/fixtures/manager-settings-security-mock-scenarios.ts`
- `security-tests/harness/manager-settings-security.harness.ts` & `settings-security.seed.ts`

## 21. Verification & Test Evidence
- Behavioral unit suite: `security-tests/unit/manager-settings-security.spec.ts`.
- Live read-only PG parity check: `security-tests/unit/manager-settings-security-live-readonly.integration.test.mjs`.
- Compile check via scratch `tsconfig.unit36.json` and repo-level `npm run test:sql-parity`.

## 22. Open Risks & Shared Follow-Ups
- `ADR-001` / `02`: `admin_security_policies` and `admin_security_fraud_alerts` absent from read-only `data-architecture-registry.json`.
- `ADR-003` (Combined Audit r2 — Unit 37): Verified all 12 tables exist on both `library_os_master` and `library_os_test`; `library_os_test` has 5 drifts vs `master` (`admin_security_fraud_alerts.severity` `text` vs `admin_security_fraud_alerts_severity_enum`, missing `branches.{logo_url,postal_code,state}`, missing `users.is_temporary_password`) — aligned strictly inside rolled-back TX verification only. Trimmed `manager-settings-security-guard.helper.ts` to `<=120L`. Note: `twoFactor.secretKey`/`qrPayload` remain returned on authenticated `GET /` solely for setup QR rendering per existing FE contract; `backupCodes` persistence is not in supplied contract.
- Shared `manager-core`: `manager-idempotency.interceptor.ts` (note: skips `DELETE` — `DELETE /sessions/:sessionId` relies on natural idempotency + DB state guard), `manager-jwt-auth.guard.ts`, host `outbox_events` relay worker, global exception filter / HTTP write E2E, CI scanners, and smoke/load checks remain outside unit writable scope.
- Existing DB rows enrolled under the old deterministic secret derivation should be rotated/re-enrolled by operators if deployed.
