# AI Repair Scope & Boundary Contract: accounting-financial-ledger

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. ApiResponse
  2. AuthGuard
  3. DataSource
  4. PinoLogger

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Execute local test suite: `npm test`
- Execute local compilation check: `npx tsc --noEmit`
- Verify with the 8-State Mock Catalog in `financial-ledger-tests/fixtures/superadmin-accounting-financial-ledger-mock-scenarios.ts`
