# AI Repair Scope & Boundary Contract: members-referral-bonus

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-referral-bonus/**`
- Read-only references: frontend `url_config.ts`, `src/core/event-registry.constants.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`7/7`, `offlineTestable: true`).

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `FINANCE.REFERRAL.CREATED` (`line 225`)
- `FINANCE.REFERRAL.VOUCHER_ISSUED` (`line 226`)
- `ADMIN.MEMBERS_DIRECTORY.UPDATED` (`line 163`)

## 4. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit31.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-tests/unit/manager-members-referral-bonus.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-tests/unit/manager-members-referral-bonus-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
