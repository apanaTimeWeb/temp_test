# AI Repair Scope & Boundary Contract: password-reset

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/**`
- Strictly prohibited from creating or modifying sibling auth sub-modules (`auth-account-registration`, `auth-password-recovery`, `auth-sign-in`) or unrelated role modules.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (4 / 7 slots):
1. `ApiResponse` (`@/core/types/api-response.types.ts`)
2. `MasterDataSource` (`public.password_reset_otps`, `public.users`, `public.user_sessions`, `public.idempotency_keys`, `public.outbox_events`, `public.audit_logs`)
3. `CoreAuthorizationContextService` (`invalidateUser` post-commit auth cache eviction)
4. `PinoLogger` (structured correlation logging via NestJS `Logger` / host Winston override)

## 3. Host Verification Commands (Rule 113)
- Unit tests: `npx --no-install tsx --test src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-tests/unit/public-auth-password-reset.test.ts`
- Type check: `npx --no-install tsc -p tsconfig.json --noEmit`
- SQL schema parity: `npm run test:sql-parity`
- 8-state mock catalog: `reset-tests/fixtures/public-auth-password-reset-mock-scenarios.ts`
- Note: Command-only sub-module (`POST /auth/reset-password`, zero `GET` endpoints). Selenium coverage belongs to paired frontend route `/auth/reset-password` (`frontend_public_auth/auth_password_reset`).
