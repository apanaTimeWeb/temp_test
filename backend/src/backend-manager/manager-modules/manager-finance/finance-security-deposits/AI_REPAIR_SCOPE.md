# AI Repair Scope & Boundary Contract: finance-security-deposits

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/**`
- Strictly prohibited from importing sibling submodules or modifying unrelated files outside this folder.

## 2. Consumed Core Contracts (Budget = 7 / 7)
- Declared in `contracts/required-core-contracts.json` (`offlineTestable: true`, `mockCatalogImplemented: true`).
- Registered emitted events (`src/core/event-registry.constants.ts`):
  - `FINANCE.SECURITY_DEPOSIT.SETTLED` (line 230)
  - `FINANCE.REFUND.CREATED` (line 227)

## 3. Verification Commands
- TypeScript check: `npx tsc -p scratch/tsconfig.unit21.json --noEmit`
- Unit suite: `npx tsx --test security-deposits-tests/unit/manager-finance-security-deposits.spec.ts`
- Live read-only PG check: `node --env-file=.env --test security-deposits-tests/unit/manager-finance-security-deposits-live-readonly.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
