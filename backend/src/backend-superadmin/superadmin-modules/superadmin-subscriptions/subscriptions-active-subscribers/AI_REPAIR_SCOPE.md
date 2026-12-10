# AI Repair Scope & Boundary Contract: subscriptions-active-subscribers

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. SuperadminJwtAuthGuard
  2. SuperadminRolesGuard
  3. SuperadminIdempotencyInterceptor
  4. SuperadminCurrentUserDecorator
  5. SuperadminValidationPipe
  6. SuperadminResponseInterceptor

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Execute local test suite: `npm test`
- Execute local compilation check: `npx tsc --noEmit`
- Verify with the 8-State Mock Catalog in `active-subscribers-tests/fixtures/superadmin-subscriptions-active-subscribers-mock-scenarios.ts`
