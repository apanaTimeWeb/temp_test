---
feature: "public-auth-sign-in"
owner_role: "public-auth"
module_version: "1.1.0"
api_contract_source: "sign-in-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Sign-In Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates `{ email, password, role }` login, `{ refreshToken }` rotation, and `{ refreshToken? }` logout; enforces 5-strike lockout in 15-minute window, async scrypt verification against `public.users`, authoritative role and active-library checks, payload-bound idempotency (`POST:/auth/login`, `POST:/auth/refresh`), replay reuse revocation, immutable `public.audit_logs`, and durable `public.outbox_events`.
- **Non-Scope / Delegated**: Account signup (`auth-account-registration`), OTP recovery (`auth-password-recovery`), password reset (`auth-password-reset`), and ORM entity DDL ownership (`src/core/identity`, `src/core/authorization`, `src/core/tenant-registry`).

## 2. Sub-Module Directory & Component Inventory (20 non-test/non-contract TS source files)
| Directory / File | Type | Responsibility |
|---|---|---|
| `sign-in.module.ts` | Module | Autonomous NestJS module wiring |
| `sign-in-controllers/public-auth-sign-in-command.controller.ts` | Command Controller | `POST /api/v1/auth/login`, `/refresh`, `/logout` (plus legacy `/auth/*` alias) |
| `sign-in-services/public-auth-sign-in.service.ts` | Domain Service | Login orchestration, lockout, active-library, post-commit cache warm |
| `sign-in-services/public-auth-sign-in-session-refresh.service.ts` | Domain Service | Refresh rotation, reuse revocation + audit/outbox, logout |
| `sign-in-repositories/public-auth-sign-in-read.repository.ts` | Read Repository | `users`, `user_login_attempts`, `role_user_assignments`, `permissions`, `libraries` |
| `sign-in-repositories/public-auth-sign-in-session-read.repository.ts` | Read Repository | `user_sessions` (`FOR UPDATE OF s`) and `idempotency_keys` |
| `sign-in-repositories/public-auth-sign-in-write.repository.ts` | Write Repository | Sessions, attempts, idempotency, outbox, audit logs, timeouts, advisory locks |
| `sign-in-domain/public-auth-sign-in-runtime.helper.ts` | Helper | `ConfigService`-based JWT config (zero `process.env`) & async/sync `crypto.scrypt` |
| `sign-in-domain/public-auth-sign-in-token.helper.ts` | Helper | HS256 JWT signing/verification & SHA-256 helpers |
| `sign-in-domain/public-auth-sign-in-session-pair.helper.ts` | Helper | Paired access + rotation-tracked refresh token builder |
| `sign-in-domain/public-auth-sign-in-validation.helper.ts` | Helper | DTO validation, header conflict check, request-id & sorted lock keys |
| `sign-in-domain/public-auth-sign-in.domain.ts` | Domain Model | Framework-free interfaces |
| `sign-in-mappers/public-auth-sign-in.mapper.ts` | Data Mapper | `toDomain()` and `toResponseDto()` |
| `sign-in-dto/public-auth-sign-in-request.dto.ts` | Request DTO | Login payload (`@Transform` trim on `email`) |
| `sign-in-dto/public-auth-refresh-request.dto.ts` | Request DTO | Refresh & logout payloads (`@Transform` trim on `refreshToken`) |
| `sign-in-dto/public-auth-sign-in-response.dto.ts` | Response DTO | Canonical session payload |
| `sign-in-constants/public-auth-sign-in.constants.ts` | Constants | Roles, lockout, timeout, audit actions, error codes |
| `sign-in-constants/public-auth-sign-in-events.constants.ts` | Constants | Canonical 4 `AUTH.SIGN_IN.*` event names |
| `sign-in-exceptions/public-auth-sign-in.exceptions.ts` | Exceptions | 12 typed `HttpException` subclasses with `messageKey` & `validationErrors[]` |
| `sign-in-types/public-auth-sign-in.types.ts` | Types | Repository/service/execution contracts |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Status Codes | Auth |
|---|---|---|---|---|
| `PublicAuthSignInCommandController` | POST | `/auth/login` | 200, 400, 401, 403, 409, 429, 500, 503 | `@Public()` + rate-limit tier |
| `PublicAuthSignInCommandController` | POST | `/auth/refresh` | 200, 400, 401, 403, 409, 429, 500, 503 | `@Public()` + rate-limit tier |
| `PublicAuthSignInCommandController` | POST | `/auth/logout` | 200, 400 | `@Public()` |

## 4. Frozen API Contract
See `sign-in-backend-contract.md` for full request/response envelopes, headers, and error codes.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Form Fields**: `email`, `password`, `role`
- **Response Fields**: `sessionId`, `accessToken`, `refreshToken`, `userId`, `email`, `displayName`, `role`, `expiresAt`, `refreshExpiresAt`, `idempotencyKey`, `mustChangePassword`

## 6. Query & Mutation Flow / Key Sequences
1. Controller reconciles `Idempotency-Key` vs `X-Idempotency-Key` (rejects mismatch/blank with `400`).
2. `login()` applies `SET LOCAL statement_timeout = 10000` and acquires sorted 64-bit advisory locks (`idem`, `emailSha256`).
3. Checks `idempotency_keys` (`email + sha256(password) + role` fingerprint), lockout (5 in 15m), async `scrypt`, user `ACTIVE`, role assignment, and `libraries` active status (non-superadmin).
4. Atomically inserts `user_sessions` (SHA-256 `jti`), `user_login_attempts`, `outbox_events` (`SESSION_CREATED`), `audit_logs` (with `request_id`), and `idempotency_keys`.
5. Post-commit warms `CoreAuthorizationContextService` cache inside safe `try/catch`.
6. `refresh()` locks session (`FOR UPDATE OF s`), checks revocation/expiry/hash reuse, rotates token, emits `SESSION_REFRESHED` + `audit_logs`. On reuse, commits revocation + `SESSION_REVOKED` + `REFRESH_TOKEN_REUSED` audit log and invalidates cache.
7. `logout()` atomically revokes active session via `RETURNING`, emits `SESSION_REVOKED` + `audit_logs`, and invalidates cache.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Request `role` is navigation context only and MUST match active, non-expired `public.role_user_assignments`.
- Non-superadmin users with `library_id` require active (non-deleted, non-`SUSPENDED`) `public.libraries` row on both `login()` and `refresh()`.

## 8. Data and State Architecture
- **MASTER_DB Tables**: `users`, `roles`, `role_user_assignments`, `permissions`, `permission_role_assignments`, `libraries`, `user_sessions`, `user_login_attempts`, `idempotency_keys`, `outbox_events`, `audit_logs` (all owned by `src/core/*` per Rule 39A).

## 9. Repository Layer & Query Methods
- Split concern-wise into `ReadRepository` (5 methods), `SessionReadRepository` (2 methods), and `WriteRepository` (9 methods). All SQL uses parameterized `$1..$n` placeholders.

## 10. Caching Strategy & Redis Key Registry
- Delegates post-commit session/permission cache warming and revocation invalidation to `CoreAuthorizationContextService` (`session:{userId}:{sessionId}`, `perms:{userId}:...`).

## 11. Event Emitter & Consumer Registry
- All 4 events registered in `src/core/event-registry.constants.ts`:
  - `AUTH.SIGN_IN.SESSION_CREATED`
  - `AUTH.SIGN_IN.SESSION_REFRESHED`
  - `AUTH.SIGN_IN.SESSION_REVOKED`
  - `AUTH.SIGN_IN.LOGIN_FAILED` (PII-scrubbed `emailSha256`)

## 12. Background Jobs & Distributed Queue Tasks
- Outbox events are relayed asynchronously by host `AuthDomainOutboxDispatchService` (no module-local cron/queue).

## 13. Concurrency, Locks & Idempotency Rules
- Sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))` prevents brute-force races and deadlocks.
- `SET LOCAL statement_timeout = 10000` guards transactions.
- `Idempotency-Key` replay sets `X-Cache: IDEMPOTENCY_HIT` and rejects changed payloads (including changed password) with `409`.

## 14. Error & Exception Registry
All 12 typed subclasses include `errorCode`, `messageKey`, and canonical `validationErrors[]` (for validation errors). Internal errors emit `INTERNAL_SERVER_ERROR` with zero raw SQL/stack leakage.

## 15. Security, PII & Audit Logging Requirements
- Async `scrypt` + `timingSafeEqual`; SHA-256 session refresh token hashes; raw email scrubbed from `LOGIN_FAILED` outbox payload; `audit_logs.request_id` recorded on session create, refresh, reuse revocation, and logout.

## 16. Approved External & Infrastructure Dependencies
- `ApiResponse`, `MasterDataSource`, `CoreAuthorizationContextService`, `ConfigService`, `PinoLogger` (5 / 7 budget).

## 17. File Responsibility Map & Architecture Exceptions
- Every file declares `// RESPONSIBILITY:` and `// FLOW:` headers. All files comply with Rule 75 line ceilings.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Master tables owned by `src/core/*` (Rule 39A).
- **ADR-002 (Resolved)**: Controller mounts `@Controller(['api/v1/auth', 'auth'])` so canonical `/api/v1/auth/*` (Rule 26) is live while legacy `/auth/*` stays backward-compatible with `frontend/next.config.mjs`.
- **ADR-003 (Resolved)**: Merged `config` + `password` helpers into `public-auth-sign-in-runtime.helper.ts`, bringing non-test/non-contract TS source file count from `21` to **`20`** (within Rule 0I `5–20` target).
- **ADR-004**: `POST /auth/login` & `/auth/refresh` remain optionally idempotent to preserve legacy clients while enforcing strict UUIDv4 + fingerprint checks whenever a key is sent.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H, 0I, 3, 5, 6, 7, 8B, 9, 13, 14, 28, 30, 35, 37, 39A, 44, 48, 50, 52, 54, 64, 75, 76, 79, 82, 82A, 85, 89, 95, 97, 99, 103, 116 verified in source & disposable PG18.

## 20. Standalone Run, Mock & Test Harness
- Harness: `sign-in-tests/harness/sign-in.harness.ts` (`sign-in.seed.ts`)
- 8-state mocks: `sign-in-tests/fixtures/public-auth-sign-in-mock-scenarios.ts`
- Unit tests: `sign-in-tests/unit/public-auth-sign-in.test.ts`

## 21. Module Portability & Host Integration Guide
1. Place `sign-in/` under `src/backend-public-auth/public-auth-modules/auth-sign-in/`.
2. Import `AuthSignInModule` from `sign-in/sign-in.module.js` in `auth-sign-in.module.ts`.
3. Register the 4 `AUTH.SIGN_IN.*` events in `src/core/event-registry.constants.ts`.
4. Ensure `MASTER_DB` migrations are applied and `ConfigModule` + `CoreAuthorizationModule` are registered globally.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Initial layered refactor.
- `1.1.0` (`2026-12-21`): Full rule audit & fixes (registered 2 missing events, Rule 75 splits, ConfigService migration, async scrypt, active-library login check, password-bound idempotency fingerprint, advisory locks + tx timeout, post-commit cache warm, reuse/logout audit+outbox, PII-scrubbed `LOGIN_FAILED`, `sign-in.module.ts` rename, stubs/mocks/docs/tests).
- `1.1.1` (`2026-12-21`): Normalized TypeORM `[rows, rowCount]` `RETURNING` tuples via `extractReturningRows()` in `rotateSessionToken` (plus `AND revoked_at IS NULL`) and `revokeSessionById`, added `tenant_scope_key = 'MASTER'` to `findIdempotencyRecord`, cast `audit_logs.request_id` with `::uuid`, and updated Rule 49 dependency docs.
