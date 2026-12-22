# AI Repair Scope & Boundary Contract: staff-directory

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`: `1/7` (`CoreAuthorizationContextService`).

## 3. Host Verification Commands
- Compile isolated unit scope: `npx tsc -p <scratch>/tsconfig.unit33.json`
- Execute unit suite via compiled Node test runner: `node --test <scratch>/unit33-dist/...`
- Verify SQL parity: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `directory-tests/fixtures/admin-staff-directory-mock-scenarios.ts`
