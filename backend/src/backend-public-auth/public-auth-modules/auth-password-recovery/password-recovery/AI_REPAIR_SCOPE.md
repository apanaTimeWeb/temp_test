# AI Repair Scope & Boundary Contract: password-recovery

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/**`
- Strictly prohibited from creating or modifying sibling auth sub-modules (`auth-account-registration`, `auth-password-reset`, `auth-sign-in`) or unrelated role modules.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (3 / 7 slots):
1. `ApiResponse` (`@/core/types/api-response.types.ts`)
2. `MasterDataSource` (`public.users`, `public.password_reset_otps`, `public.idempotency_keys`, `public.outbox_events`, `public.audit_logs`)
3. `PinoLogger` (structured correlation logging via NestJS `Logger` / host Winston override)

## 3. Host Verification Commands (Rule 113)
- Unit tests: `npx --no-install tsx --test src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-tests/unit/public-auth-password-recovery.test.ts`
- Type check: `npx --no-install tsc -p tsconfig.json --noEmit`
- SQL schema parity: `npm run test:sql-parity`
- 8-state mock catalog: `recovery-tests/fixtures/public-auth-password-recovery-mock-scenarios.ts`
- Note: Command-only sub-module (`POST /auth/forgot-password`, zero `GET` endpoints). Selenium coverage belongs to paired frontend route `/auth/forgot-password` (`frontend_public_auth/auth_password_recovery`).
