# AI Repair Scope & Boundary Contract: finance-payment-promises

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/**`
- Do NOT rewrite applied migration `1796600000022-ManagerFinancePaymentPromises-CreateTable.ts`.
- Strictly prohibited from importing sibling submodules or modifying unrelated files outside this folder.

## 2. Consumed Core Contracts (Budget = 7 / 7)
- Declared in `contracts/required-core-contracts.json` (`offlineTestable: true`, `mockCatalogImplemented: true`).
- Registered emitted event: `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`).

## 3. Verification Commands
- TypeScript check: `npx tsc -p scratch/tsconfig.unit19.json --noEmit`
- Unit suite: `npx tsx --test payment-promises-tests/unit/manager-finance-payment-promises.spec.ts`
- Live read-only PG check: `node --env-file=.env --test payment-promises-tests/unit/manager-finance-payment-promises-live-readonly.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
