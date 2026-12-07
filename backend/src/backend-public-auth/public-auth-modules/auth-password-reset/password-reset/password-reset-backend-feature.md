---
feature: "public-auth-password-reset"
owner_role: "public-auth"
module_version: "1.0.0"
api_contract_source: "password-reset-backend-contract.md"
last_verified_date: "2026-12-07"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Password Reset Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Validates `{ otp, newPassword }`, verifies the SHA-256 OTP digest against unconsumed/unrevoked/unexpired `public.password_reset_otps` rows, enforces `max_attempts`, consumes the OTP atomically, updates the scrypt password hash in `public.users`, and revokes all active `public.user_sessions`.
- **Non-Scope / Delegated**: OTP issuance (`auth-password-recovery`), sign-in (`auth-sign-in`), and core table DDL (`src/core/identity`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `reset-controllers/public-auth-password-reset-command.controller.ts` | Command Controller | Exposes `POST /api/v1/auth/reset-password` (`200 OK`) |
| `reset-services/public-auth-password-reset.service.ts` | Domain Service | Orchestrates OTP verification, consumption, password update, session revocation |
| `reset-repositories/public-auth-password-reset-read.repository.ts` | Read Repository | Fetches active OTP by SHA-256 digest |
| `reset-repositories/public-auth-password-reset-write.repository.ts` | Write Repository | Atomically consumes OTP, updates password, revokes sessions |
| `reset-mappers/public-auth-password-reset.mapper.ts` | Data Mapper | Pure `toOtpDomain()` & `toResponseDto()` |
| `reset-domain/public-auth-password-reset.domain.ts` | Domain Model | Framework-free domain interfaces |
| `reset-dto/public-auth-password-reset-request.dto.ts` | Request DTO | `class-validator` + `@ApiProperty` validated DTO |
| `reset-dto/public-auth-password-reset-response.dto.ts` | Response DTO | Canonical reset response DTO |
| `reset-constants/public-auth-password-reset.constants.ts` | Constants | Error codes & domain events |
| `reset-exceptions/public-auth-password-reset.exceptions.ts` | Exceptions | Typed `HttpException` subclasses |
| `reset-tests/harness/password-reset.harness.ts` | Test Harness | Standalone DI wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthPasswordResetCommandController` | POST | `/api/v1/auth/reset-password` | Verify OTP and reset password | 200, 400, 401, 503 | Public |

## 4. Frozen API Contract
- **Request**: `{ otp: string (6 digits), newPassword: string (>=8, uppercase, digit) }`.
- **Response**: `ApiSuccess<PublicAuthPasswordResetResponseDto>` (`{ userId, sessionsRevoked: true, idempotencyKey }`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `auth_password_reset` form (`otp`, `newPassword`; `confirmPassword` client-only) and completion state.

## 6. Query & Mutation Flow / Key Sequences
1. Validate `PublicAuthPasswordResetRequestDto`.
2. Hash `otp` (SHA-256) and `newPassword` (scrypt).
3. Inside transaction, lookup active OTP, check `attemptCount < maxAttempts`, atomically consume OTP (`RETURNING id`), update `public.users.password_hash`, and revoke all active `public.user_sessions`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Public endpoint gated by valid, unexpired, unconsumed 6-digit OTP digest.

## 8. Data and State Architecture
- Tables: `public.password_reset_otps`, `public.users`, `public.user_sessions`.

## 9. Repository Layer & Query Methods
- Split `PublicAuthPasswordResetReadRepository` & `PublicAuthPasswordResetWriteRepository`.

## 10. Caching Strategy & Redis Key Registry
- None; session revocation updates `public.user_sessions.status = 'REVOKED'` atomically.

## 11. Event Emitter & Consumer Registry
- **Emitted Events**: `AUTH.PASSWORD_RESET.COMPLETED`, `AUTH.PASSWORD_RESET.SESSIONS_REVOKED`.

## 12. Background Jobs & Distributed Queue Tasks
- None.

## 13. Concurrency, Locks & Idempotency Rules
- `consumeOtp` uses conditional `UPDATE ... WHERE consumed_at IS NULL AND revoked_at IS NULL AND expires_at > clock_timestamp() RETURNING id` to prevent OTP replay race conditions.

## 14. Error & Exception Registry
- `VALIDATION.DTO.FAILED` (400), `AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED` (401), `AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED` (401), `AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE` (503).

## 15. Security, PII & Audit Logging Requirements
- All active sessions are revoked upon password reset (Rule 52).

## 16. Approved External & Infrastructure Dependencies
- `ApiResponse`, `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers present on all files. Zero exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Atomic conditional `UPDATE` prevents concurrent double-consumption of a single OTP.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H, 0I, 3, 5, 6, 7, 9, 28, 37, 39A, 48, 52, 64, 75, 76, 79, 82, 82A, 89, 116 verified.

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `reset-tests/harness/password-reset.harness.ts`
- **8-State Mock Catalog**: `reset-tests/fixtures/public-auth-password-reset-mock-scenarios.ts`
- **Unit Test**: `reset-tests/unit/public-auth-password-reset.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `password-reset/` into `auth-password-reset/`.
2. Register `AuthPasswordResetModule` in `auth-password-reset.module.ts`.
3. Ensure `MASTER_DB` has `password_reset_otps`, `users`, `user_sessions`.
4. Run unit tests.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Full layered refactor + harness + 8-state mocks + doc trio.
