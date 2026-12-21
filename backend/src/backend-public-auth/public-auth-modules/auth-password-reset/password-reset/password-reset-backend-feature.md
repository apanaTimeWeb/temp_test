---
feature: "public-auth-password-reset"
owner_role: "public-auth"
module_version: "1.1.0"
api_contract_source: "password-reset-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Password Reset Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates `{ identity?, otp, newPassword }`, enforces payload-bound UUIDv4 idempotency (incl. `sha256(newPassword)` & canonical phone/email identity), verifies non-deleted/unconsumed/unrevoked/unexpired OTP digest (`FOR UPDATE`), enforces `max_attempts`, atomically consumes the OTP, rotates async `scrypt` password hash in `public.users`, revokes all active `public.user_sessions`, appends `AUTH.PASSWORD_RESET.COMPLETED` + `AUTH.PASSWORD_RESET.SESSIONS_REVOKED` outbox events and `audit_logs` (`request_id`), and invalidates auth cache post-commit safely.
- **Non-Scope / Delegated**: OTP issuance & DDL ownership (`auth-password-recovery` owns `public.password_reset_otps`), sign-in (`auth-sign-in`), core table DDL (`src/core/identity`, `src/core/audit`, `src/core/event-infrastructure`, `src/core/idempotency`), and frontend proxy rewrite (`frontend/next.config.mjs`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `password-reset.module.ts` | Sub-Module Definition | Registers controller, service, repos, and mapper (Rule 0H) |
| `reset-controllers/public-auth-password-reset-command.controller.ts` | Command Controller | Exposes `POST /auth/reset-password` (`200 OK`, replay `X-Cache: IDEMPOTENCY_HIT`) |
| `reset-services/public-auth-password-reset.service.ts` | Domain Service | Orchestrates validation, canonical fingerprint, locks, OTP verify/consume, async scrypt, revocation, post-commit cache eviction |
| `reset-repositories/public-auth-password-reset-read.repository.ts` | Read Repository | Non-empty identity lookup, soft-delete-aware `FOR UPDATE` OTP fetch, `idempotency_keys` lookup |
| `reset-repositories/public-auth-password-reset-write.repository.ts` | Write Repository | `SET LOCAL statement_timeout`, sorted 64-bit advisory locks, attempt increment, atomic OTP consume, password update, session revoke, outbox, audit, idempotency |
| `reset-mappers/public-auth-password-reset.mapper.ts` | Data Mapper | Pure `toOtpDomain()` & `toResponseDto()` |
| `reset-domain/public-auth-password-reset.domain.ts` | Domain Model | Framework-free domain interfaces |
| `reset-dto/public-auth-password-reset-request.dto.ts` | Request DTO | `@Transform(trim)` on `identity` + `class-validator` + `@ApiProperty` DTO |
| `reset-dto/public-auth-password-reset-response.dto.ts` | Response DTO | Canonical reset response DTO |
| `reset-types/public-auth-password-reset.types.ts` | Types | Isolated repo/idempotency/outbox/audit input types |
| `reset-constants/public-auth-password-reset.constants.ts` | Constants | Rate tier, tx timeout (10s), audit action, error registry |
| `reset-constants/public-auth-password-reset-events.constants.ts` | Event Constants | Local `COMPLETED` & `SESSIONS_REVOKED` event names |
| `reset-exceptions/public-auth-password-reset.exceptions.ts` | Exceptions | Typed `HttpException` subclasses with `errorCode`, `messageKey`, and `validationErrors[]` |
| `reset-locales/{en,hi}/public-auth-password-reset-{errors,messages}.json` | Locales | EN/HI translations incl. `PASSWORD_RESET_TRANSACTION_FAILED` (Rule 107) |
| `reset-tests/{unit,fixtures,harness}/` | Tests & Harness | Unit tests, 8-state mock catalog, standalone harness & seed |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthPasswordResetCommandController` | POST | `/auth/reset-password` (FE proxy: `/api/auth/reset-password`) | Verify OTP and reset password | 200, 400, 401, 409, 429, 500, 503 | `@Public()` |

## 4. Frozen API Contract
- **Request**: `{ identity?: string, otp: string (6 digits), newPassword: string (8–128, uppercase, digit) }`.
- **Headers**: optional `Idempotency-Key` / `X-Idempotency-Key` (UUIDv4), optional `X-Request-Id`.
- **Response**: `ApiSuccess<PublicAuthPasswordResetResponseDto>` (`{ userId, sessionsRevoked: true, idempotencyKey }`) + `X-Cache: IDEMPOTENCY_HIT` header on replay.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `frontend_public_auth/auth_password_reset`: `otp` (6 digits), `newPassword` (8–128, upper, digit; `confirmPassword` client-only), response `{ userId, sessionsRevoked, idempotencyKey }`, and exact error codes (`OTP_INVALID_OR_EXPIRED`, `OTP_ATTEMPTS_EXCEEDED`, `IDEMPOTENCY_CONFLICT`, `DATABASE_UNAVAILABLE`, `RATE_LIMIT.REQUEST.EXCEEDED`).

## 6. Query & Mutation Flow / Key Sequences
1. Controller validates header parity (`Idempotency-Key` vs `X-Idempotency-Key` mismatch → `400`).
2. Service validates UUIDv4 (rejects blank/invalid), DTO, and non-blank optional `identity`.
3. Computes canonical identity + SHA-256 fingerprint (`{ identity, otpDigest, passwordDigest }`).
4. Inside `MASTER_DB` transaction: sets `SET LOCAL statement_timeout = 10000`, acquires sorted 64-bit `pg_advisory_xact_lock`, checks idempotency replay (`X-Cache: IDEMPOTENCY_HIT` or `409`).
5. Locks active non-deleted OTP (`FOR UPDATE`), verifies `attemptCount < maxAttempts`, atomically consumes OTP (`RETURNING id`), hashes `newPassword` with async `crypto.scrypt` (`salt:hex`), updates `users.password_hash`, revokes active `user_sessions`, appends both outbox events, `audit_logs` (`request_id`), and `idempotency_keys`.
6. On invalid OTP with bound user, increments `attempt_count` on latest active non-deleted OTP.
7. Post-commit (when not replayed), calls `authContext.invalidateUser(userId)` wrapped safely in `try/catch`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `@Public()` endpoint on `MASTER_DB` gated by valid, unexpired, unconsumed, non-deleted 6-digit OTP digest.

## 8. Data and State Architecture
- Owned tables: **none** (consumes `public.password_reset_otps` owned by `auth-password-recovery`, and core `public.users`, `public.user_sessions`, `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys` per Rule 39A). Zero DDL migrations owned here.

## 9. Repository Layer & Query Methods
- Concern-split into `PublicAuthPasswordResetReadRepository` (3 read methods) and `PublicAuthPasswordResetWriteRepository` (timeout, locks, 7 write methods). 100% parameterized SQL; `extractReturningRows()` normalizes TypeORM/pg RETURNING tuples (Rule 70).

## 10. Caching Strategy & Redis Key Registry
- No business read cache. Post-commit calls `CoreAuthorizationContextService.invalidateUser(userId)` safely (`Rule 106`).

## 11. Event Emitter & Consumer Registry
- **Emitted Events** (both registered in `src/core/event-registry.constants.ts` under `AUTH_DOMAIN_EVENT_TYPES`, version `1`):
  - `AUTH.PASSWORD_RESET.COMPLETED`: `{ userId }`
  - `AUTH.PASSWORD_RESET.SESSIONS_REVOKED`: `{ userId, reason: 'PASSWORD_RESET' }`

## 12. Background Jobs & Distributed Queue Tasks
- None owned directly; host `authWorker` drains both outbox events to Redis Streams.

## 13. Concurrency, Locks & Idempotency Rules
- Sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))` + `FOR UPDATE` + conditional `UPDATE ... RETURNING id` guarantee a single OTP can never be consumed twice concurrently.
- Fingerprint includes `sha256(newPassword)` + canonical identity + `otpDigest`; replay emits `X-Cache: IDEMPOTENCY_HIT`.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` (`validationErrors[]`, `messageKey`)
- `401 AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED`
- `401 AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED`
- `409 AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT`
- `500 AUTH.PASSWORD_RESET.TRANSACTION_FAILED`
- `503 AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE`

## 15. Security, PII & Audit Logging Requirements
- Async `crypto.scrypt` (`salt:hex`, identical to `auth-sign-in`), all active sessions revoked, zero raw OTP/password/identity in logs or outbox payloads, `audit_logs.request_id` recorded.

## 16. Approved External & Infrastructure Dependencies
- Core slots (`4 / 7`): `ApiResponse`, `MasterDataSource`, `CoreAuthorizationContextService`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers present on all files. Zero Rule 75 ceiling exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Atomic conditional `UPDATE` + sorted 64-bit advisory lock prevents concurrent double-consumption of a single OTP.
- **ADR-002 (Resolved — Rule 26)**: Controller mounts `@Controller(['api/v1/auth', 'auth'])`, exposing canonical `POST /api/v1/auth/reset-password` alongside legacy alias `POST /auth/reset-password`.
- **ADR-003 (Rule 117 RAG)**: `NOT_APPLICABLE` — command-only sub-module (`POST /api/v1/auth/reset-password`, zero `GET` endpoints).
- **ADR-004 (Resolved — Rule 107 Locale Layout)**: Migrated to `reset-locales/{en,hi}/public-auth-password-reset-{errors,messages}.json`.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H (`password-reset.module.ts`), 0I (depth=1, 13 TS source files)
- [x] Rules 3, 5, 6, 7, 9, 14, 28, 29, 30, 35, 36, 37, 39A, 41, 46, 48, 50, 52, 64, 70, 75, 76, 79, 80, 82, 82A, 89, 97, 98, 103, 106, 107, 115, 116
- [x] Rule 26 (`/api/v1` prefix): Mounts `@Controller(['api/v1/auth', 'auth'])` (`ADR-002` resolved)
- [ ] Rule 117 (`?format=rag`): `NOT_APPLICABLE` (`ADR-003`)

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `reset-tests/harness/password-reset.harness.ts`
- **Seed**: `reset-tests/harness/password-reset.seed.ts`
- **8-State Mock Catalog**: `reset-tests/fixtures/public-auth-password-reset-mock-scenarios.ts` (`FORBIDDEN` = `403`)
- **Unit Test**: `reset-tests/unit/public-auth-password-reset.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `password-reset/` into `auth-password-reset/`.
2. Register `AuthPasswordResetModule` from `./password-reset/password-reset.module.js` in `auth-password-reset.module.ts`.
3. Register `AUTH.PASSWORD_RESET.COMPLETED` & `AUTH.PASSWORD_RESET.SESSIONS_REVOKED` in `src/core/event-registry.constants.ts`.
4. Run unit tests.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Initial layered refactor + harness + 8-state mocks + doc trio.
- `1.1.0` (`2026-12-21`): Registered both outbox events in `event-registry.constants.ts`; added `deleted_at IS NULL` across OTP read/consume/increment queries; added `$1/$2 <> ''` identity guards; canonical phone/email + `sha256(newPassword)` fingerprint; sorted 64-bit advisory locks + `SET LOCAL statement_timeout`; async `scrypt`; safe post-commit `invalidateUser`; `X-Cache: IDEMPOTENCY_HIT`; `audit_logs.request_id`; header conflict/blank checks; `Logger`; `messageKey` & `validationErrors[]`; EN/HI `PASSWORD_RESET_TRANSACTION_FAILED`; Rule 0H rename; manifest `4/7`; `FORBIDDEN` mock `403`; docs/stubs/collection parity; disposable PG18 concurrent reset race test.
- `1.1.1` (`2026-12-21`): Added `tenant_scope_key = 'MASTER'` to `findIdempotencyRecord`, capped `incrementFailedOtpAttempts` with `AND attempt_count < max_attempts`, aligned `SERVER_500` mock errorCode to `AUTH.PASSWORD_RESET.TRANSACTION_FAILED`, and updated Rule 49 dependency docs & Rule 26/107 feature-doc entries.
