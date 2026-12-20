# AI Repair Scope & Boundary Contract: finance-renewals

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/**`
- Strictly prohibited from importing sibling submodules or modifying unrelated files outside this folder.

## 2. Consumed Core Contracts (Budget = 7 / 7)
- Declared in `contracts/required-core-contracts.json` (`offlineTestable: true`, `mockCatalogImplemented: true`).
- Registered emitted events (`src/core/event-registry.constants.ts`):
  - `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` (line 122)
  - `FINANCE.PAYMENT.CREATED` (line 223)
  - `COMMUNICATION.NOTIFICATION.CREATED` (line 210)

## 3. Verification Commands
- TypeScript check: `npx tsc -p scratch/tsconfig.unit20.json --noEmit`
- Unit suite: `npx tsx --test renewals-tests/unit/manager-finance-renewals.spec.ts`
- Live read-only PG check: `node --env-file=.env --test renewals-tests/unit/manager-finance-renewals-live-readonly.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
