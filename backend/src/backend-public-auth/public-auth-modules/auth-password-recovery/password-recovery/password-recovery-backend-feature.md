---
feature: "public-auth-password-recovery"
owner_role: "public-auth"
module_version: "1.1.0"
api_contract_source: "password-recovery-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Password Recovery Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Accepts `{ identity }` (email or phone), acquires sorted 64-bit advisory locks per canonical identity/key, revokes prior active (`deleted_at IS NULL`) unconsumed OTPs for matched active users, issues a SHA-256 hashed 6-digit OTP (15-min TTL, max 5 attempts), writes durable `outbox_events` (`AUTH.PASSWORD_RECOVERY.OTP_ISSUED`), `audit_logs` (with `request_id`), and `idempotency_keys` (both matched and unmatched accounts with `actor_id = NULL` via `1796600000060`), and returns an identical enumeration-safe `200 OK` envelope.
- **Non-Scope / Delegated**: OTP verification & password update (`auth-password-reset`), SMS/email dispatch worker consuming `AUTH.PASSWORD_RECOVERY.OTP_ISSUED`, core identity/audit/outbox/idempotency DDL (`src/core/*`), and frontend proxy rewrite (`frontend/next.config.mjs`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `password-recovery.module.ts` | Sub-Module Definition | Registers controller, service, repos, and mapper (Rule 0H) |
| `recovery-controllers/public-auth-password-recovery-command.controller.ts` | Command Controller | Exposes `POST /auth/forgot-password` (`200 OK`, replay `X-Cache: IDEMPOTENCY_HIT`) |
| `recovery-services/public-auth-password-recovery.service.ts` | Domain Service | Validates DTO/headers, canonicalizes identity, locks, revokes & issues OTP, handles replay & logs |
| `recovery-repositories/public-auth-password-recovery-read.repository.ts` | Read Repository | Parameterized identity match (`$2 <> ''` NULL-phone guard) and `idempotency_keys` lookup |
| `recovery-repositories/public-auth-password-recovery-write.repository.ts` | Write Repository | `SET LOCAL statement_timeout`, sorted `pg_advisory_xact_lock`, soft-delete-aware OTP revoke, OTP insert, outbox, audit, idempotency |
| `recovery-repositories/public-auth-password-reset-otp.entity.ts` | TypeORM Entity | Authoritative `MASTER_DB` entity for `public.password_reset_otps` |
| `recovery-mappers/public-auth-password-recovery.mapper.ts` | Data Mapper | Pure `toIdentityMatchDomain()` & `toResponseDto()` |
| `recovery-domain/public-auth-password-recovery.domain.ts` | Domain Model | Framework-free domain interfaces |
| `recovery-dto/public-auth-password-recovery-request.dto.ts` | Request DTO | `@Transform(trim)` + `class-validator` + `@ApiProperty` DTO |
| `recovery-dto/public-auth-password-recovery-response.dto.ts` | Response DTO | Enumeration-safe acceptance payload |
| `recovery-types/public-auth-password-recovery.types.ts` | Types | Isolated repo/idempotency/outbox/audit input types |
| `recovery-constants/public-auth-password-recovery.constants.ts` | Constants | OTP TTL (15m), max attempts (5), tx timeout (10s), rate tier, error registry |
| `recovery-constants/public-auth-password-recovery-events.constants.ts` | Event Constants | Local `PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS.OTP_ISSUED` constant |
| `recovery-exceptions/public-auth-password-recovery.exceptions.ts` | Exceptions | Typed `HttpException` subclasses with `errorCode`, `messageKey`, and `validationErrors[]` |
| `recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.ts` | Migration | Owned MASTER_DB migration creating `public.password_reset_otps` |
| `recovery-migrations/1796600000061-PublicAuthPasswordRecovery-EnsureDeletedAt.ts` | Migration | Forward additive migration ensuring `deleted_at` exists on legacy `public.password_reset_otps` tables |
| `recovery-locales/{en,hi}/public-auth-password-recovery-{errors,messages}.json` | Locales | EN/HI error & message translations (Rule 107) |
| `recovery-tests/{unit,fixtures,harness}/` | Tests & Harness | Unit tests, 8-state mock catalog, standalone harness & seed |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthPasswordRecoveryCommandController` | POST | `/auth/forgot-password` (FE proxy: `/api/auth/forgot-password`) | Request recovery OTP | 200, 400, 409, 429, 500, 503 | `@Public()` |

## 4. Frozen API Contract
- **Request**: `{ identity: string }` (`@Transform(trim)`, non-empty, max 255).
- **Headers**: optional `Idempotency-Key` / `X-Idempotency-Key` (UUIDv4), optional `X-Request-Id`.
- **Response**: `ApiSuccess<PublicAuthPasswordRecoveryResponseDto>` (`{ accepted: true, idempotencyKey }`) + `X-Cache: IDEMPOTENCY_HIT` header on replay.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `frontend_public_auth/auth_password_recovery` (`public_auth_password_recovery_features.md`): single `identity` field (`max 255`), `{ accepted, idempotencyKey }`, and exact error codes (`AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT`, `AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE`, `RATE_LIMIT.REQUEST.EXCEEDED`).

## 6. Query & Mutation Flow / Key Sequences
1. Controller validates header parity (`Idempotency-Key` vs `X-Idempotency-Key` mismatch → `400`).
2. Service validates UUIDv4 (rejects blank/invalid), DTO via `validateSync({ whitelist: true, forbidNonWhitelisted: true })`, and non-blank trimmed `identity`.
3. Canonicalizes `identity`: lowercase trimmed email if `@` present, otherwise whitespace-stripped phone; computes SHA-256 fingerprint from canonical identity.
4. Inside `MASTER_DB` transaction: sets `SET LOCAL statement_timeout = 10000`, acquires sorted 64-bit `pg_advisory_xact_lock` on canonical identity (and key if supplied).
5. Replays matching `idempotency_keys` with `X-Cache: IDEMPOTENCY_HIT`; rejects altered canonical identity with `409`.
6. Matches active user (`deleted_at IS NULL`, `$2 <> ''` NULL-phone guard); if matched, revokes active non-deleted OTPs, inserts SHA-256 hashed OTP, appends `outbox_events` and `audit_logs` (with `request_id`). Persists `idempotency_keys` for both matched (`actor_id = userId`) and unmatched (`actor_id = NULL`) requests.
7. Always returns `{ accepted: true }` regardless of account existence.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `@Public()` endpoint on `MASTER_DB`; never reveals whether an account exists. No tenant DB touched.

## 8. Data and State Architecture
- **Owned table**: `public.password_reset_otps` (`MASTER_DB`, soft-delete `deleted_at`, `PK_password_reset_otps`, `CHK_password_reset_otps_attempts`, `CHK_password_reset_otps_channel`, `FK_password_reset_otps_users_user_id` → `public.users(id)` `ON DELETE RESTRICT`, `IDX_password_reset_otps_user_id`, partial `IDX_password_reset_otps_active_digest`).
- **Core host tables**: read `public.users`; write `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys`.

## 9. Repository Layer & Query Methods
- Concern-split into `PublicAuthPasswordRecoveryReadRepository` (2 read methods) and `PublicAuthPasswordRecoveryWriteRepository` (timeout, locks, 5 write methods). 100% parameterized SQL.

## 10. Caching Strategy & Redis Key Registry
- No business read cache. Pre-auth rate limiting handled by host `CorePlatformIngressMiddleware`; idempotency replay backed by PostgreSQL `public.idempotency_keys` (24h TTL).

## 11. Event Emitter & Consumer Registry
- **Emitted Event**: `AUTH.PASSWORD_RECOVERY.OTP_ISSUED` (version `1`), registered in `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`).
- **Transport**: Transactional outbox (`public.outbox_events`) → `AuthDomainOutboxDispatchService` → Redis Streams.
- **Payload**: `{ otpId, userId, channel, expiresAt, deliveryPending: true }` (zero raw OTP/email/phone).

## 12. Background Jobs & Distributed Queue Tasks
- None owned directly; host `authWorker` drains `AUTH.PASSWORD_RECOVERY.OTP_ISSUED`.

## 13. Concurrency, Locks & Idempotency Rules
- Sorted 64-bit `pg_advisory_xact_lock(hashtextextended($1, 0))` keyed by canonical identity (whitespace-stripped phone or lowercased email) guarantees at most 1 active unrevoked OTP across concurrent requests.
- `23505` idempotency violation mapped to `409`. Replay emits `X-Cache: IDEMPOTENCY_HIT`.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` (`validationErrors[]`, `messageKey`)
- `409 AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT`
- `500 AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED`
- `503 AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE`

## 15. Security, PII & Audit Logging Requirements
- Only SHA-256 `otp_digest` and `idempotency_key_digest` are persisted; raw OTP, email, and phone are never stored in logs or outbox payloads.
- `PublicAuthHttpExceptionFilter` redacts arbitrary 5xx prose.

## 16. Approved External & Infrastructure Dependencies
- Core slots (`3 / 7`): `ApiResponse`, `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers present on all files. Zero Rule 75 ceiling exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Enumeration-safe `200 OK` prevents account discovery attacks.
- **ADR-002 (Resolved — Rule 26)**: Controller mounts `@Controller(['api/v1/auth', 'auth'])`, exposing canonical `POST /api/v1/auth/forgot-password` alongside legacy alias `POST /auth/forgot-password`.
- **ADR-003 (Resolved — Anonymous Idempotency)**: Forward additive migration `1796600000060-CoreIdempotency-AllowAnonymousActor` makes `public.idempotency_keys.actor_id` nullable with partial unique index `UQ_idempotency_keys_anon_scope_endpoint_key`; unmatched requests now persist `actor_id = NULL`, replay identically, and return `409` on payload mismatch (anti-enumeration + Rule 103).
- **ADR-004 (Rule 117 RAG)**: `NOT_APPLICABLE` — command-only sub-module (`POST /api/v1/auth/forgot-password`, zero `GET` endpoints).
- **ADR-005 (Resolved — Rule 107 Locale Layout)**: Migrated to `recovery-locales/{en,hi}/public-auth-password-recovery-{errors,messages}.json`.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H (`password-recovery.module.ts`), 0I (depth=1, 16 TS source files)
- [x] Rules 3, 5, 6, 7, 9, 14, 28, 29, 30, 35, 36, 37, 39A, 39B, 41, 46, 48, 50, 64, 75, 76, 79, 80, 82, 82A, 89, 95, 97, 98, 100, 103, 107, 115, 116
- [x] Rule 26 (`/api/v1` prefix): Mounts `@Controller(['api/v1/auth', 'auth'])` (`ADR-002` resolved)
- [ ] Rule 117 (`?format=rag`): `NOT_APPLICABLE` (zero `GET` endpoints — `ADR-004`)

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `recovery-tests/harness/password-recovery.harness.ts`
- **Seed**: `recovery-tests/harness/password-recovery.seed.ts`
- **8-State Mock Catalog**: `recovery-tests/fixtures/public-auth-password-recovery-mock-scenarios.ts` (`FORBIDDEN` = `403`)
- **Unit Test**: `recovery-tests/unit/public-auth-password-recovery.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `password-recovery/` into `auth-password-recovery/`.
2. Register `AuthPasswordRecoveryModule` from `./password-recovery/password-recovery.module.js` in `auth-password-recovery.module.ts`.
3. Ensure `MASTER_DB` has `public.users`, `public.password_reset_otps`, `public.outbox_events`, `public.audit_logs`, and `public.idempotency_keys`.
4. Run unit tests.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Initial layered refactor + harness + 8-state mocks + doc trio.
- `1.1.0` (`2026-12-21`): Canonical phone/email fingerprint & 64-bit sorted advisory locks, `SET LOCAL statement_timeout`, `deleted_at IS NULL` in OTP revocation, `$2 <> ''` NULL-phone guard, `X-Cache: IDEMPOTENCY_HIT`, `audit_logs.request_id`, header mismatch/blank rejection, `Logger`, `messageKey` & `validationErrors[]`, EN/HI `PASSWORD_RECOVERY_TRANSACTION_FAILED`, Rule 0H module rename, `FORBIDDEN` mock `403`, docs/stubs/collection parity, and disposable PG18 concurrent OTP test.
- `1.1.1` (`2026-12-21`): Forward additive migration `1796600000061-PublicAuthPasswordRecovery-EnsureDeletedAt` (reconciles missing `deleted_at` on legacy `password_reset_otps`), `tenant_scope_key = 'MASTER'` in idempotency lookup, `SERVER_500` mock errorCode aligned to `AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED`, and Rule 49 dependency docs updated.
