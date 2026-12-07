---
feature: "public-auth-password-recovery"
owner_role: "public-auth"
module_version: "1.0.0"
api_contract_source: "password-recovery-backend-contract.md"
last_verified_date: "2026-12-07"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Public Auth Password Recovery Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Accepts `{ identity }` (email or phone), revokes prior unconsumed OTPs for matched active users, issues a SHA-256 hashed 6-digit OTP with 15-minute expiry, and returns an identical enumeration-safe `200 OK` acceptance envelope regardless of account existence.
- **Non-Scope / Delegated**: OTP verification & password update (`auth-password-reset`), SMS/email dispatch worker, and core table DDL (`src/core/identity`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `recovery-controllers/public-auth-password-recovery-command.controller.ts` | Command Controller | Exposes `POST /api/v1/auth/forgot-password` (`200 OK`) |
| `recovery-services/public-auth-password-recovery.service.ts` | Domain Service | Validates DTO, resolves identity, revokes & issues OTP safely |
| `recovery-repositories/public-auth-password-recovery-read.repository.ts` | Read Repository | Matches active user by normalized email or phone |
| `recovery-repositories/public-auth-password-recovery-write.repository.ts` | Write Repository | Revokes old OTPs and inserts new `password_reset_otps` row |
| `recovery-mappers/public-auth-password-recovery.mapper.ts` | Data Mapper | Pure `toIdentityMatchDomain()` & `toResponseDto()` |
| `recovery-domain/public-auth-password-recovery.domain.ts` | Domain Model | Framework-free domain interfaces |
| `recovery-dto/public-auth-password-recovery-request.dto.ts` | Request DTO | `class-validator` + `@ApiProperty` validated DTO |
| `recovery-dto/public-auth-password-recovery-response.dto.ts` | Response DTO | Enumeration-safe acceptance payload |
| `recovery-constants/public-auth-password-recovery.constants.ts` | Constants | OTP TTL (15m), max attempts (5), error codes |
| `recovery-exceptions/public-auth-password-recovery.exceptions.ts` | Exceptions | Typed `HttpException` subclasses |
| `recovery-tests/harness/password-recovery.harness.ts` | Test Harness | Standalone DI wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `PublicAuthPasswordRecoveryCommandController` | POST | `/api/v1/auth/forgot-password` | Request recovery OTP | 200, 400, 503 | Public |

## 4. Frozen API Contract
- **Request**: `{ identity: string }`.
- **Response**: `ApiSuccess<PublicAuthPasswordRecoveryResponseDto>` (`{ accepted: true, idempotencyKey }`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Matches `auth_password_recovery` single `identity` field and generic accepted state.

## 6. Query & Mutation Flow / Key Sequences
1. Validate `PublicAuthPasswordRecoveryRequestDto`.
2. Normalize email/phone and hash `Idempotency-Key` if present.
3. Inside transaction, lookup user; if matched, revoke prior active OTPs and insert new SHA-256 OTP digest.
4. Always return `{ accepted: true }` without revealing existence.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Public endpoint; never reveals whether an account exists in `MASTER_DB`.

## 8. Data and State Architecture
- Tables: `public.users` (`deleted_at IS NULL`), `public.password_reset_otps`.

## 9. Repository Layer & Query Methods
- Split `PublicAuthPasswordRecoveryReadRepository` & `PublicAuthPasswordRecoveryWriteRepository`.

## 10. Caching Strategy & Redis Key Registry
- None in this sub-module.

## 11. Event Emitter & Consumer Registry
- **Emitted Events**: `AUTH.PASSWORD_RECOVERY.OTP_ISSUED`.

## 12. Background Jobs & Distributed Queue Tasks
- None directly; delivery handled downstream.

## 13. Concurrency, Locks & Idempotency Rules
- Prior unconsumed OTPs are revoked atomically inside the transaction before inserting the new OTP.

## 14. Error & Exception Registry
- `VALIDATION.DTO.FAILED` (400), `AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE` (503).

## 15. Security, PII & Audit Logging Requirements
- Only SHA-256 `otp_digest` and `idempotency_key_digest` are persisted; raw OTP is never stored or returned.

## 16. Approved External & Infrastructure Dependencies
- `ApiResponse`, `MasterDataSource`, `PinoLogger`. Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
- `// RESPONSIBILITY:` and `// FLOW:` headers present on all files. Zero exceptions.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Enumeration-safe response prevents account discovery attacks.

## 19. Rule Compliance Checklist
- [x] Rules 0A.2, 0H, 0I, 3, 5, 6, 7, 9, 28, 37, 39A, 48, 64, 75, 76, 79, 82, 82A, 89, 116 verified.

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `recovery-tests/harness/password-recovery.harness.ts`
- **8-State Mock Catalog**: `recovery-tests/fixtures/public-auth-password-recovery-mock-scenarios.ts`
- **Unit Test**: `recovery-tests/unit/public-auth-password-recovery.test.ts`

## 21. Module Portability & Host Integration Guide
1. Copy `password-recovery/` into `auth-password-recovery/`.
2. Register `AuthPasswordRecoveryModule` in `auth-password-recovery.module.ts`.
3. Ensure `MASTER_DB` has `public.users` and `public.password_reset_otps`.
4. Run unit tests.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-07`): Full layered refactor + harness + 8-state mocks + doc trio.
