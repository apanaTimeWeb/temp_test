# AI Repair Scope & Boundary Contract: sign-in

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/**`

## 2. Consumed Core Contracts (Budget 5 / 7)
1. `ApiResponse<T>` (Universal Discriminated Union Envelope)
2. `MasterDataSource` (PostgreSQL identity, authorization, tenant registry, session, audit, idempotency, and outbox tables owned by `src/core/*`)
3. `CoreAuthorizationContextService` (Post-commit session cache warm & invalidation)
4. `ConfigService` (Injected environment configuration; zero direct `process.env` reads per Rule 13)
5. `PinoLogger` (Structured Correlation Logger)

## 3. Host Verification Commands
- Typecheck: `npx --no-install tsc -p tsconfig.json --noEmit`
- Unit tests: `npx --no-install tsx --test src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-tests/unit/public-auth-sign-in.test.ts`
- SQL parity: `npm run test:sql-parity`
- Outbox DLQ: `npm run test:core-outbox-dlq`
