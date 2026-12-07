---
feature: "public-auth-sign-in"
owner_role: "public-auth"
module_version: "1.0.0"
api_contract_source: "sign-in-backend-contract.md"
last_verified_date: "2026-12-07"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Sign-In Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates `{ email, password, role }` login requests, enforces 5-strike failed login lockout within a 15-minute window, verifies scrypt password digests against `public.users`, enforces authoritative role assignment via `public.role_user_assignments`, and records sessions + login attempts in a single transaction.
- **Non-Scope / Delegated**: Account signup (`auth-account-registration`), OTP recovery (`auth-password-recovery`), password reset (`auth-password-reset`), and ORM entity DDL ownership (`src/core/identity`, `src/core/authorization`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `sign-in-controllers/public-auth-sign-in-command.controller.ts` | Command Controller | Exposes `POST /api/v1/auth/login` with Swagger & `HttpStatus` |
| `sign-in-services/public-auth-sign-in.service.ts` | Domain Service | Validates DTO, verifies scrypt password, enforces lockout & role check |
| `sign-in-repositories/public-auth-sign-in-read.repository.ts` | Read Repository | Parameterized lookups on `public.users`, `user_login_attempts`, `role_user_assignments` |
| `sign-in-repositories/public-auth-sign-in-write.repository.ts` | Write Repository | Inserts `public.user_sessions` (SHA-256 hash) and `public.user_login_attempts` |
| `sign-in-mappers/public-auth-sign-in.mapper.ts` | Data Mapper | Pure `toDomain()` and `toResponseDto()` |
| `sign-in-domain/public-auth-sign-in.domain.ts` | Domain Model | Framework-free domain interfaces |
| `sign-in-dto/public-auth-sign-in-request.dto.ts` | Request DTO | `class-validator` + `@ApiProperty` validated payload |
| `sign-in-dto/public-auth-sign-in-response.dto.ts` | Response DTO | Canonical session response payload |
| `sign-in-constants/public-auth-sign-in.constants.ts` | Constants | `PublicAuthSignInRole` enum, lockout limits, error codes |
| `sign-in-exceptions/public-auth-sign-in.exceptions.ts` | Exceptions | Typed `HttpException` subclasses |
| `sign-in-tests/harness/sign-in.harness.ts` | Test Harness | Standalone DI wiring for offline tests |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthSignInCommandController` | POST | `/api/v1/auth/login` | Authenticate user and create session | 200, 400, 401, 403, 429, 503 | Public (rate-limited at gateway) |

## 4. Frozen API Contract
### Request Shapes
- `POST /api/v1/auth/login`: `PublicAuthSignInRequestDto` (`email: string`, `password: string`, `role: 'superadmin' | 'admin' | 'manager'`).
### Response Shapes
- `ApiSuccess<PublicAuthSignInResponseDto>`: `{ success: true, message, requestId, statusCode: 200, data: { sessionId, userId, email, displayName, role, expiresAt, idempotencyKey } }`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Form Fields**: `email`, `password`, `role`
- **Response Fields**: `sessionId`, `userId`, `email`, `displayName`, `role`, `expiresAt`, `idempotencyKey`

## 6. Query & Mutation Flow / Key Sequences
1. Controller receives `PublicAuthSignInRequestDto` + `Idempotency-Key` header.
2. Service validates DTO (`whitelist: true, forbidNonWhitelisted: true`) and checks `DataSource.isInitialized`.
3. Inside `dataSource.transaction`, `ReadRepository.findUserByEmail` fetches active user.
4. `ReadRepository.countRecentFailedAttempts` checks 5-attempt lockout window.
5. `verifyPassword` compares scrypt hash; `ReadRepository.findAssignedRolesByUserId` checks authoritative role.
6. `WriteRepository.createSession` persists SHA-256 token hash; `WriteRepository.recordAttempt` logs `SUCCESS`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Public unauthenticated endpoint; `role` in request body is navigation context only and MUST match an active, non-expired row in `public.role_user_assignments`.

## 8. Data and State Architecture
- **Master Tables Read/Written**: `public.users`, `public.roles`, `public.role_user_assignments`, `public.user_sessions`, `public.user_login_attempts` (owned by `src/core/identity` & `src/core/authorization` per Rule 39A).
- **Soft-Delete Policy**: `deleted_at IS NULL` enforced on user, role, and assignment queries.

## 9. Repository Layer & Query Methods
- Split into `PublicAuthSignInReadRepository` and `PublicAuthSignInWriteRepository` using parameterized `$1` queries.

## 10. Caching Strategy & Redis Key Registry
- None in this sub-module; lockout count is queried from `public.user_login_attempts` inside the login transaction.

## 11. Event Emitter & Consumer Registry
- **Emitted Events**: `AUTH.SIGN_IN.SESSION_CREATED`, `AUTH.SIGN_IN.LOGIN_FAILED`.

## 12. Background Jobs & Distributed Queue Tasks
- None (synchronous authentication flow).

## 13. Concurrency, Locks & Idempotency Rules
- Accepts `Idempotency-Key` header; raw session tokens are never stored (only SHA-256 `session_token_hash`).

## 14. Error & Exception Registry
| Exception Class | Domain Error Code | HTTP Status |
|---|---|---|
| `PublicAuthSignInValidationException` | `VALIDATION.DTO.FAILED` | `HttpStatus.BAD_REQUEST` |
| `PublicAuthSignInInvalidCredentialsException` | `AUTH.SIGN_IN.INVALID_CREDENTIALS` | `HttpStatus.UNAUTHORIZED` |
| `PublicAuthSignInAccountLockedException` | `AUTH.SIGN_IN.ACCOUNT_LOCKED` | `HttpStatus.TOO_MANY_REQUESTS` |
| `PublicAuthSignInAccountInactiveException` | `AUTH.SIGN_IN.ACCOUNT_INACTIVE` | `HttpStatus.FORBIDDEN` |
| `PublicAuthSignInRoleNotAssignedException` | `AUTH.SIGN_IN.ROLE_NOT_ASSIGNED` | `HttpStatus.FORBIDDEN` |
| `PublicAuthSignInDatabaseUnavailableException` | `AUTH.SIGN_IN.DATABASE_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` |

## 15. Security, PII & Audit Logging Requirements
- Passwords verified with `timingSafeEqual` on scrypt digests; raw tokens/passwords never logged or returned.

## 16. Approved External & Infrastructure Dependencies
- `ApiResponse` (`@/core/types/api-response.types.ts`), `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every file declares `// RESPONSIBILITY:` and `// FLOW:` headers. No Rule 75 line-ceiling exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Master identity tables remain owned by `src/core/identity` (Rule 39A); `sign-in-repositories` queries them via parameterized SQL.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H, 0I, 3, 5, 6, 7, 9, 28, 37, 39A, 48, 54, 64, 75, 76, 79, 82, 82A, 85, 89, 95, 116 verified.

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `sign-in-tests/harness/sign-in.harness.ts`
- **8-State Mock Catalog**: `sign-in-tests/fixtures/public-auth-sign-in-mock-scenarios.ts`
- **Unit Test**: `sign-in-tests/unit/public-auth-sign-in.test.ts`

## 21. Module Portability & Host Integration Guide
1. Place `sign-in/` under `src/backend-public-auth/public-auth-modules/auth-sign-in/`.
2. Import `AuthSignInModule` in `auth-sign-in.module.ts`.
3. Ensure `MASTER_DB` contains `src/core/identity` & `src/core/authorization` tables.
4. Run unit tests against compiled JS or NestJS test runner.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Full layered refactor (repositories, mapper, domain, constants, exceptions, DTOs, harness, 8-state mocks).
