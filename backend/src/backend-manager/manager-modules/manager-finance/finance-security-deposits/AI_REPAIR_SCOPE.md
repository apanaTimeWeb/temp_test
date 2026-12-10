# AI Repair Scope & Boundary Contract: finance-security-deposits

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Execute local test suite: `npm test`
- Execute local compilation check: `npx tsc --noEmit`
- Verify with the 8-State Mock Catalog in `security-deposits-tests/fixtures/manager-finance-security-deposits-mock-scenarios.ts`
