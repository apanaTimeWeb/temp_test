# AI Repair Scope & Boundary Contract: finance-fines-payments

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/**`
- Do NOT rewrite applied migration `1796600000021-ManagerFinanceFinesPayments-CreateTable.ts`.
- Strictly prohibited from importing sibling submodules or modifying unrelated files outside this folder.

## 2. Consumed Core Contracts (Budget = 7 / 7)
- Declared in `contracts/required-core-contracts.json` (`offlineTestable: true`, `mockCatalogImplemented: true`).
- Registered emitted event: `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`).

## 3. Verification Commands
- TypeScript check: `npx tsc -p scratch/tsconfig.unit18.json --noEmit`
- Unit suite: `npx tsx --test fines-payments-tests/unit/manager-finance-fines-payments.spec.ts`
- Live read-only PG check: `node --env-file=.env --test fines-payments-tests/unit/manager-finance-fines-payments-live-readonly.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
