# AI Repair Scope & Boundary Contract: account-registration

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/**`
- Strictly prohibited from creating or modifying sibling auth sub-modules (`auth-sign-in`, `auth-password-recovery`, `auth-password-reset`) or unrelated role modules.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (3 / 7 slots):
1. `ApiResponse` (`@/core/types/api-response.types.ts`)
2. `MasterDataSource` (`public.users`, `public.roles`, `public.role_user_assignments`, `public.public_auth_registrations`, `public.idempotency_keys`, `public.outbox_events`, `public.audit_logs`)
3. `PinoLogger` (structured correlation logging via NestJS `Logger` / host Winston override)

## 3. Host Verification Commands (Rule 113)
- Unit tests: `npx --no-install tsx --test src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-tests/unit/public-auth-account-registration.test.ts`
- Type check: `npx --no-install tsc -p tsconfig.json --noEmit`
- SQL schema parity: `npm run test:sql-parity`
- 8-state mock catalog: `registration-tests/fixtures/public-auth-registration-mock-scenarios.ts`
- Note: Command-only sub-module (`POST /auth/signup`, zero `GET` endpoints). Selenium coverage belongs to paired frontend route `/auth/signup` (`frontend_public_auth/auth_account_registration`); backend source readiness is separate from browser E2E runtime verification.
