# AI Repair Scope & Boundary Contract: seats-history

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-seats/seats-history/**`
- Read-only references: frontend `url_config.ts` / `api.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, applied migration `1796600000028`, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`6/7`, `offlineTestable: true`). Read-only module — no mutating routes, no events emitted.

## 3. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit32.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-seats/seats-history/history-tests/unit/manager-seats-history.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-seats/seats-history/history-tests/unit/manager-seats-history-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
