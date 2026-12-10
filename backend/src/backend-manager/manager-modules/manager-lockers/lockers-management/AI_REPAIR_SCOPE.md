# AI Repair Scope & Boundary Contract: lockers-management

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-lockers/lockers-management/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Execute local test suite: `npm test`
- Execute local compilation check: `npx tsc --noEmit`
- Verify with the 8-State Mock Catalog in `management-tests/fixtures/manager-lockers-management-mock-scenarios.ts`
