# AI Repair Scope & Boundary Contract: members-group-admission

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-group-admission/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Execute local test suite: `npm test`
- Execute local compilation check: `npx tsc --noEmit`
- Verify with the 8-State Mock Catalog in `group-admission-tests/fixtures/manager-members-group-admission-mock-scenarios.ts`
