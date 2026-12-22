# AI Repair Scope & Boundary Contract: integrations-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. SuperadminJwtAuthGuard
  2. SuperadminRolesGuard
  3. SuperadminIdempotencyInterceptor
  4. SuperadminCurrentUserDecorator
  5. SuperadminValidationPipe
  6. SuperadminResponseInterceptor
  7. DataSource

## 3. Emitted Outbox Domain Events (Canonical Rule 50)
- `WEBHOOK.ENDPOINT.SAVED`, `WEBHOOK.ENDPOINT.DELETED`
- `API_ACCESS.KEY.SAVED`, `API_ACCESS.KEY.REVOKED`
- `INTEGRATION.ENTITLEMENT.UPDATED`
- `API_RATE_LIMIT.POLICY.UPDATED`
- `INTEGRATION.PROVIDER.UPDATED`
- `WEBHOOK.DELIVERY.RETRY_QUEUED`
*(Pending registration in host `src/core/event-registry.constants.ts`.)*

## 4. Rule 0I Split Note
- This directory currently bundles **8 `@Module`s** (`NON_TEST_SOURCE_TS=83 > 25`, 7+ entity lifecycles). Splitting into sibling submodules requires updating `superadmin-integrations.module.ts` outside this unit scope; tracked in `BACKEND_RULE_CHECKLIST.md`.

## 5. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit19.json`
- Unit tests: `node --test` on all 16 compiled unit test suites
- Read-only PG integration test: `node --test` on `superadmin-integrations-overview-pg.integration.test.js`
- SQL parity check: `npm run test:sql-parity`
