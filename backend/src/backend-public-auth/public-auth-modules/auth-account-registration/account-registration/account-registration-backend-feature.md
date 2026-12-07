---
feature: "public-auth-account-registration"
owner_role: "public-auth"
module_version: "1.0.0"
api_contract_source: "account-registration-backend-contract.md"
last_verified_date: "2026-12-07"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Account Registration Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates new library owner registration payloads (`ownerName`, `libraryName`, `email`, `phone`, `password`), enforces idempotent replay by `Idempotency-Key`, checks duplicate email/phone across `public.users`, creates the user + `admin` role assignment + `PENDING_WIZARD` registration record atomically.
- **Non-Scope / Delegated**: Sign-in (`auth-sign-in`), onboarding wizard (`superadmin-libraries-onboarding-setup`), and core table DDL ownership (`src/core/identity`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `registration-controllers/public-auth-account-registration-command.controller.ts` | Command Controller | Exposes `POST /api/v1/auth/signup` (`201 Created`) |
| `registration-services/public-auth-account-registration.service.ts` | Domain Service | Orchestrates idempotency replay, conflict checks, and creation |
| `registration-repositories/public-auth-registration-read.repository.ts` | Read Repository | Checks `idempotency_key`, duplicate email/phone, `admin` role ID |
| `registration-repositories/public-auth-registration-write.repository.ts` | Write Repository | Inserts `public.users`, `role_user_assignments`, `public_auth_registrations` |
| `registration-mappers/public-auth-registration.mapper.ts` | Data Mapper | Pure `toDomain()` and `toResponseDto()` |
| `registration-domain/public-auth-registration.domain.ts` | Domain Model | Framework-free registration domain interface |
| `registration-dto/public-auth-registration-request.dto.ts` | Request DTO | `class-validator` + `@ApiProperty` validated signup DTO |
| `registration-dto/public-auth-registration-response.dto.ts` | Response DTO | Registration summary response DTO |
| `registration-constants/public-auth-registration.constants.ts` | Constants | `PublicAuthRegistrationStatus` enum & error codes |
| `registration-exceptions/public-auth-registration.exceptions.ts` | Exceptions | Typed `HttpException` subclasses |
| `registration-tests/harness/account-registration.harness.ts` | Test Harness | Standalone DI wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthAccountRegistrationCommandController` | POST | `/api/v1/auth/signup` | Register owner account | 201, 400, 409, 503 | Public |

## 4. Frozen API Contract
- **Request**: `{ ownerName, libraryName, email, phone, password }` (`confirmPassword` remains client-only).
- **Response**: `ApiSuccess<PublicAuthRegistrationResponseDto>` with `registrationId`, `userId`, `ownerName`, `libraryName`, `email`, `phone`, `status: 'PENDING_WIZARD'`, `idempotencyKey`, `createdAt`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `auth_account_registration` form fields (`ownerName`, `libraryName`, `email`, `phone`, `password`) and response fields.

## 6. Query & Mutation Flow / Key Sequences
1. Validate DTO + normalize `email` (lowercase) and `phone` (strip spaces).
2. Check `ReadRepository.findByIdempotencyKey` -> replay if found.
3. Check `existsByEmail` / `existsByPhone` -> `409 Conflict` if duplicate.
4. Hash password (scrypt), create user, assign `admin` role, insert `public_auth_registrations` row in one transaction.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Public signup endpoint; assigns initial `admin` role for onboarding wizard; no tenant DB created yet.

## 8. Data and State Architecture
- Tables: `public.users`, `public.roles`, `public.role_user_assignments`, `public.public_auth_registrations` (`deleted_at IS NULL`).

## 9. Repository Layer & Query Methods
- Split `PublicAuthRegistrationReadRepository` & `PublicAuthRegistrationWriteRepository`.

## 10. Caching Strategy & Redis Key Registry
- None; idempotency deduplication backed by PostgreSQL `idempotency_key`.

## 11. Event Emitter & Consumer Registry
- **Emitted Events**: `AUTH.REGISTRATION.CREATED`.

## 12. Background Jobs & Distributed Queue Tasks
- None.

## 13. Concurrency, Locks & Idempotency Rules
- `Idempotency-Key` prevents duplicate user/registration creation on network retry.

## 14. Error & Exception Registry
- `VALIDATION.DTO.FAILED` (400), `AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED` (409), `AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED` (409), `AUTH.REGISTRATION.DATABASE_UNAVAILABLE` (503).

## 15. Security, PII & Audit Logging Requirements
- Password hashed with scrypt; `password_hash` never returned.

## 16. Approved External & Infrastructure Dependencies
- `ApiResponse`, `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers present on all files. Zero line-ceiling exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: `confirmPassword` is validated client-side only; backend stores normalized email/phone.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H, 0I, 3, 5, 6, 7, 9, 28, 37, 39A, 48, 64, 75, 76, 79, 82, 82A, 89, 95, 103, 116 verified.

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `registration-tests/harness/account-registration.harness.ts`
- **8-State Mock Catalog**: `registration-tests/fixtures/public-auth-registration-mock-scenarios.ts`
- **Unit Test**: `registration-tests/unit/public-auth-account-registration.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `account-registration/` into `auth-account-registration/`.
2. Register `AuthAccountRegistrationModule` in `auth-account-registration.module.ts`.
3. Ensure `MASTER_DB` schema has `public.users` and `public.public_auth_registrations`.
4. Run unit test suite.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Full layered refactor + harness + 8-state mocks + doc trio.
