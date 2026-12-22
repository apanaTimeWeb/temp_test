# AI Repair Scope & Boundary Contract: staff-attendance

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`: `0/7` external host contracts.

## 3. Host Verification Commands
- Compile isolated unit scope: `npx tsc -p <scratch>/tsconfig.unit32.json`
- Execute unit suite via compiled Node test runner: `node --test <scratch>/unit32-dist/...`
- Verify SQL parity: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `attendance-tests/fixtures/admin-staff-attendance-mock-scenarios.ts`
