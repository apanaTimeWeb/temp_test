# AI Repair Scope & Boundary Contract: members-enquiries

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-enquiries/**`
- Read-only references: frontend `url_config.ts` / `api.ts`, `src/core/event-registry.constants.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, applied migrations, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`7/7`, `offlineTestable: true`):
- `JwtAuthGuard`
- `RolesGuard`
- `ManagerTenantId`
- `IdempotencyInterceptor`
- `PaginationQueryDto`
- `buildPaginationMeta`
- `TypeORM DataSource`

## 3. Registered Emitted Events
- `MEMBER.ENQUIRY.CREATED` (`src/core/event-registry.constants.ts:234`)
- `MEMBER.ENQUIRY.FOLLOW_UP_ADDED` (`src/core/event-registry.constants.ts:235`)
- `MEMBER.ENQUIRY.STATUS_UPDATED` (`src/core/event-registry.constants.ts:236`)

## 4. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit27.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/unit/manager-members-enquiries.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/unit/manager-members-enquiries-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
