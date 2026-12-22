# AI Repair Scope & Boundary Contract: features-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/**`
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
- `FEATURES.PLATFORM_DEFAULT.TOGGLED`
- `FEATURES.PLATFORM_DEFAULT.UPDATED`
- `FEATURES.PLAN_ENTITLEMENT.UPDATED`
- `FEATURES.TENANT_OVERRIDE.SAVED`
- `FEATURES.TENANT_OVERRIDE.DELETED`
*(Pending registration in host `src/core/event-registry.constants.ts`.)*

## 4. Rule 0I Split Note
- This directory currently hosts two `@Module`s (`FeaturesOverviewModule` + `FeaturesTenantOverridesModule`) with `>25` non-test source TS files and 3 entity lifecycles. Split requires updating domain aggregator `superadmin-features.module.ts` outside this unit scope; tracked in `BACKEND_RULE_CHECKLIST.md`.

## 5. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit18.json`
- Unit tests: `node --test` on all 9 compiled unit test suites
- Read-only PG integration test: `node --test` on `superadmin-features-overview-pg.integration.test.js`
- SQL parity check: `npm run test:sql-parity`
