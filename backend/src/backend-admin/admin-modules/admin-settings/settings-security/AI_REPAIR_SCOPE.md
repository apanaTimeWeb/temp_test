# AI Repair Scope & Boundary Contract: settings-security

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-settings/settings-security/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`: `CoreAuthorizationContextService` (`1/7`, targeted `invalidateSession` and `invalidateUser`).

## 3. Host Verification Commands
- Compile isolated unit scope: `npx tsc -p <scratch>/tsconfig.unit28.json`
- Execute unit suite via compiled Node test runner: `node --test <scratch>/unit28-dist/...`
- Verify SQL parity: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `security-tests/fixtures/admin-settings-security-mock-scenarios.ts`
