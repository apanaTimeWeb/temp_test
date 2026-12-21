---
feature: "public-auth-account-registration"
owner_role: "public-auth"
module_version: "1.1.0"
api_contract_source: "account-registration-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Account Registration Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates new library owner registration payloads (`ownerName`, `libraryName`, `email`, `phone`, `password`), enforces payload-bound UUIDv4 idempotent replay (`idempotency_keys` + `public_auth_registrations`), serializes concurrent duplicate `idempotency_key`/`email`/`phone` checks with sorted PostgreSQL advisory locks, creates `public.users`, `public.role_user_assignments` (`admin`), `public.public_auth_registrations` (`PENDING_WIZARD`), `public.outbox_events` (`AUTH.REGISTRATION.CREATED`), and `public.audit_logs` atomically in one MASTER_DB transaction.
- **Non-Scope / Delegated**: Sign-in (`auth-sign-in`), password recovery (`auth-password-recovery`), password reset (`auth-password-reset`), onboarding wizard (`superadmin-libraries-onboarding-setup`), core identity/authz/audit/outbox/idempotency DDL ownership (`src/core/*`), and frontend proxy rewrite (`frontend/next.config.mjs`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `account-registration.module.ts` | Sub-Module Definition | Registers controller, service, repos, and mapper (Rule 0H) |
| `registration-controllers/public-auth-account-registration-command.controller.ts` | Command Controller | Exposes `POST /auth/signup` (`201 Created`, replay `X-Cache: IDEMPOTENCY_HIT`) |
| `registration-services/public-auth-account-registration.service.ts` | Domain Service | Orchestrates validation, sanitization, async scrypt hashing, advisory locks, replay, conflicts, outbox, and audit |
| `registration-repositories/public-auth-registration-read.repository.ts` | Read Repository | Parameterized checks for `idempotency_keys`, `public_auth_registrations`, `users` email/phone, and `roles` (`admin`) |
| `registration-repositories/public-auth-registration-write.repository.ts` | Write Repository | `SET LOCAL statement_timeout`, sorted `pg_advisory_xact_lock`, inserts for `users`, `role_user_assignments`, `public_auth_registrations`, `outbox_events`, `audit_logs`, `idempotency_keys` |
| `registration-repositories/public-auth-registration.entity.ts` | TypeORM Entity | Authoritative `MASTER_DB` entity for `public.public_auth_registrations` |
| `registration-mappers/public-auth-registration.mapper.ts` | Data Mapper | Pure `toDomain()` and `toResponseDto()` |
| `registration-domain/public-auth-registration.domain.ts` | Domain Model | Framework-free registration domain interface |
| `registration-dto/public-auth-registration-request.dto.ts` | Request DTO | `@Transform(trim)` + `class-validator` + `@ApiProperty` DTO |
| `registration-dto/public-auth-registration-response.dto.ts` | Response DTO | Registration summary response DTO |
| `registration-types/public-auth-registration.types.ts` | Types | Isolated repo/idempotency/outbox/audit input types |
| `registration-constants/public-auth-registration.constants.ts` | Constants | Status enum, limits, tx timeout, rate tier, error registry |
| `registration-constants/public-auth-registration-events.constants.ts` | Event Constants | Local `PUBLIC_AUTH_REGISTRATION_EVENTS.CREATED` constant |
| `registration-exceptions/public-auth-registration.exceptions.ts` | Exceptions | Typed `HttpException` subclasses with `errorCode`, `messageKey`, and canonical `validationErrors` |
| `registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.ts` | Migration | Owned MASTER_DB migration creating `public.public_auth_registrations` |
| `registration-locales/{en,hi}/public-auth-account-registration-{errors,messages}.json` | Locales | EN/HI error & message translations (Rule 107) |
| `registration-tests/{unit,fixtures,harness}/` | Tests & Harness | Unit tests, 8-state mock catalog, standalone harness & seed |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthAccountRegistrationCommandController` | POST | `/auth/signup` (FE proxy: `/api/auth/signup`) | Register owner account | 201, 400, 409, 429, 500, 503 | `@Public()` |

## 4. Frozen API Contract
- **Request**: `{ ownerName, libraryName, email, phone, password }` (`confirmPassword` is client-only and rejected by `forbidNonWhitelisted`).
- **Headers**: `Idempotency-Key` / `X-Idempotency-Key` (UUIDv4), optional `X-Request-Id`.
- **Response**: `ApiSuccess<PublicAuthRegistrationResponseDto>` with `registrationId`, `userId`, `ownerName`, `libraryName`, `email`, `phone`, `status: 'PENDING_WIZARD'`, `idempotencyKey`, `createdAt`, plus `X-Cache: IDEMPOTENCY_HIT` header on idempotency replay.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `frontend_public_auth/auth_account_registration` (`public_auth_registration_features.md`):
  - Form inputs: `ownerName` (2–120), `libraryName` (2–160), `email` (≤255), `phone` (`/^\+91\s?\d{10}$/`), `password` (8–128, ≥1 upper, ≥1 digit).
  - Response data: `registrationId`, `userId`, `ownerName`, `libraryName`, `email`, `phone`, `status`, `idempotencyKey`, `createdAt`.
  - Error codes matched 1:1 with FE `PUBLIC_AUTH_REGISTRATION_ERROR_CODES`.

## 6. Query & Mutation Flow / Key Sequences
1. Controller checks header parity (`Idempotency-Key` vs `X-Idempotency-Key` mismatch → `400`).
2. Service validates UUIDv4 (rejects blank/invalid), DTO via `validateSync({ whitelist: true, forbidNonWhitelisted: true })`, and post-sanitization min lengths (`>= 2`).
3. Normalizes `email` (lowercase, trim), `phone` (strip whitespace), and hashes payload fingerprint (`ownerName`, `libraryName`, `email`, `phone`, `sha256(password)`).
4. Inside `MASTER_DB` transaction: sets `SET LOCAL statement_timeout = 10000`, acquires sorted `pg_advisory_xact_lock` on key/email/phone.
5. Replays matching `idempotency_keys` (or fallback `public_auth_registrations`) with `X-Cache: IDEMPOTENCY_HIT`; rejects altered payload with `409 AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT`.
6. Rejects duplicate `email` / `phone` (`409`), verifies `admin` role exists (`500` if absent).
7. Hashes password with async `crypto.scrypt` (`salt:hex`, identical format to `auth-sign-in`), inserts `users`, `role_user_assignments`, `public_auth_registrations`, `outbox_events`, `audit_logs` (with `request_id`), and `idempotency_keys`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `@Public()` unauthenticated signup endpoint on `MASTER_DB`; client cannot supply role, tenant, or status.
- Server assigns authoritative default `admin` role from `public.roles`. No tenant DB created at signup.

## 8. Data and State Architecture
- **Owned table**: `public.public_auth_registrations` (`MASTER_DB`, soft-delete `deleted_at`, `PK_public_auth_registrations`, `UQ_public_auth_registrations_idempotency_key`, `CHK_public_auth_registrations_revision`, `CHK_public_auth_registrations_status`, `FK_public_auth_registrations_users_user_id` → `public.users(id)` `ON DELETE RESTRICT`, indexes on `user_id`, `email`, `library_id`).
- **Core host tables written transactionally**: `public.users`, `public.role_user_assignments`, `public.outbox_events`, `public.audit_logs`, `public.idempotency_keys` (read-only lookup on `public.roles`).

## 9. Repository Layer & Query Methods
- Concern-split into `PublicAuthRegistrationReadRepository` (5 read methods) and `PublicAuthRegistrationWriteRepository` (timeout, locks, 6 write methods). 100% parameterized SQL (`$1..$N`).

## 10. Caching Strategy & Redis Key Registry
- No business read cache. Pre-auth IP rate limiting handled by host `CorePlatformIngressMiddleware` in Redis; idempotency replay backed durably in PostgreSQL `public.idempotency_keys` (24h TTL) + `public.public_auth_registrations`.

## 11. Event Emitter & Consumer Registry
- **Emitted Event**: `AUTH.REGISTRATION.CREATED` (version `1`), declared locally in `public-auth-registration-events.constants.ts` and registered in `src/core/event-registry.constants.ts` (`AUTH_DOMAIN_EVENT_TYPES`).
- **Transport**: Transactional outbox (`public.outbox_events`) → `AuthDomainOutboxDispatchService` → Redis Streams.
- **Payload**: `{ registrationId, userId, libraryName }` (no raw email/phone/password).

## 12. Background Jobs & Distributed Queue Tasks
- None owned directly. Host `authWorker` (`CoreResourceChangeOutboxWorker`) drains `AUTH.REGISTRATION.CREATED` from `public.outbox_events`.

## 13. Concurrency, Locks & Idempotency Rules
- Sorted PostgreSQL `pg_advisory_xact_lock(hashtextextended($1, 0))` prevents deadlocks and closes the concurrent `phone` duplicate race (no DB unique index on `users.phone` in `core/identity`).
- `23505` unique violation fallback maps email/phone/idempotency races to `409`.
- `Idempotency-Key` / `X-Idempotency-Key` bound to SHA-256 fingerprint (including `sha256(password)`); replay sets `X-Cache: IDEMPOTENCY_HIT`.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` (`validationErrors[]`, `messageKey`)
- `409 AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED`
- `409 AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED`
- `409 AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT`
- `500 AUTH.REGISTRATION.ROLE_PROVISIONING_FAILED`
- `500 AUTH.REGISTRATION.TRANSACTION_FAILED`
- `503 AUTH.REGISTRATION.DATABASE_UNAVAILABLE`

## 15. Security, PII & Audit Logging Requirements
- Async `crypto.scrypt` with random 16-byte salt (64-byte derived key, exact `salt:hex` format compatible with `auth-sign-in`).
- Zero plaintext password, email, or phone in logs, outbox payload, or `audit_logs.new_value`.
- `PublicAuthHttpExceptionFilter` redacts arbitrary 5xx prose and validates `errorCode` regex.

## 16. Approved External & Infrastructure Dependencies
- Core slots (`3 / 7`): `ApiResponse`, `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers on all source files. Zero Rule 75 ceiling exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: `confirmPassword` is validated client-side only; backend rejects unknown properties (`forbidNonWhitelisted`).
- **ADR-002 (Resolved — Rule 26)**: Controller mounts `@Controller(['api/v1/auth', 'auth'])`, exposing canonical `POST /api/v1/auth/signup` alongside legacy alias `POST /auth/signup` for `frontend/next.config.mjs`.
- **ADR-003 (Rule 103 Error Code — Coordinated FE+BE Pending)**: Retains `AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT` because frontend `public_auth_registration.constants.ts:20` matches that exact string; changing backend alone would break localized `409` handling (`Gate 3 #09`).
- **ADR-004 (Rule 117 RAG)**: `NOT_APPLICABLE` — command-only sub-module (`POST /api/v1/auth/signup`, zero `GET` endpoints).
- **ADR-005 (Resolved — Rule 107 Locale Layout)**: Migrated to `registration-locales/{en,hi}/public-auth-account-registration-{errors,messages}.json`.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H (`account-registration.module.ts`), 0I (depth=1, 15 TS source files)
- [x] Rules 3, 5, 6, 7, 9, 14, 28, 30, 35, 36, 37, 39A, 39B, 41, 46, 48, 50, 64, 75, 76, 79, 80, 82, 82A, 89, 95, 97, 98, 100, 103, 107, 115, 116
- [x] Rule 26 (`/api/v1` prefix): Mounts `@Controller(['api/v1/auth', 'auth'])` (`ADR-002` resolved)
- [ ] Rule 117 (`?format=rag`): `NOT_APPLICABLE` (zero `GET` endpoints — `ADR-004`)
- [ ] Rule 103 error code string: `AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT` retained pending coordinated FE+BE rename (`ADR-003`)

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `registration-tests/harness/account-registration.harness.ts`
- **Seed**: `registration-tests/harness/account-registration.seed.ts`
- **8-State Mock Catalog**: `registration-tests/fixtures/public-auth-registration-mock-scenarios.ts` (`FORBIDDEN` = `403`, `SERVER_500` = `INTERNAL_SERVER_ERROR`)
- **Unit Test**: `registration-tests/unit/public-auth-account-registration.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `account-registration/` into `auth-account-registration/`.
2. Register `AuthAccountRegistrationModule` from `./account-registration/account-registration.module.js` in `auth-account-registration.module.ts`.
3. Register `PublicAuthRegistrationEntity` & `PublicAuthAccountRegistrationCreateTable1796600000001` in `MASTER_DB` registry and `'AUTH.REGISTRATION.CREATED'` in `src/core/event-registry.constants.ts`.
4. Run `npx --no-install tsx --test src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-tests/unit/public-auth-account-registration.test.ts`.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Initial layered refactor + harness + 8-state mocks + doc trio.
- `1.1.0` (`2026-12-21`): Registered `AUTH.REGISTRATION.CREATED` in `event-registry.constants.ts`; added sorted advisory locks + `SET LOCAL statement_timeout` + async `scrypt` + password-bound fingerprint + `X-Cache: IDEMPOTENCY_HIT` + `audit_logs.request_id` + header conflict/blank rejection + post-sanitization min-length check + `messageKey` & canonical `validationErrors` + filter 5xx prose redaction + EN/HI `REGISTRATION_TRANSACTION_FAILED` + Rule 0H module rename + doc/stub/collection parity + real PG disposable-DB integration check.
