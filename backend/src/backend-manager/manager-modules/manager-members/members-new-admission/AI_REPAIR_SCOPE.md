# AI Repair Scope & Boundary Contract: members-new-admission

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-new-admission/**`
- Read-only references: frontend `url_config.ts` / `api.ts`, `src/core/event-registry.constants.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`6/7`, `offlineTestable: true`).

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.MEMBERS_DIRECTORY.CREATED` (`line 161`)
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` (`line 172`)
- `ADMIN.LOCKERS_MATRIX.UPDATED` (`line 158`)
- `FINANCE.PAYMENT.CREATED` (`line 223`)
- `FINANCE.SECURITY_DEPOSIT.CREATED` (`line 229`)
- `MEMBER.COUPON.UPDATED` (`line 233`)
- `MEMBER.ENQUIRY.STATUS_UPDATED` (`line 236`)

## 4. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit30.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/unit/manager-members-new-admission.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/unit/manager-members-new-admission-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
