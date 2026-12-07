# AI Repair Scope & Boundary Contract: sign-in

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `src/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/**`

## 2. Consumed Core Contracts (Budget <= 7)
1. `ApiResponse<T>` (Universal Discriminated Union Envelope)
2. `MasterDataSource` (PostgreSQL identity & role tables owned by `src/core/identity` & `src/core/authorization`)
3. `PinoLogger` (Structured Correlation Logger)

## 3. Host Verification Commands
- Typecheck: `npx tsc --noEmit`
- Unit tests: `node --test sign-in-tests/unit/public-auth-sign-in.test.ts` (or host NestJS runner)
