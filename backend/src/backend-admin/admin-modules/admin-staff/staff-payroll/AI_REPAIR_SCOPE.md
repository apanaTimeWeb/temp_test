# AI Repair Scope & Boundary Contract: staff-payroll

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`: `0/7` external host contracts.

## 3. Host Verification Commands
- Compile isolated unit scope: `npx tsc -p <scratch>/tsconfig.unit34.json`
- Execute unit suite via compiled Node test runner: `node --test <scratch>/unit34-dist/...`
- Verify SQL parity: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `payroll-tests/fixtures/admin-staff-payroll-mock-scenarios.ts`
