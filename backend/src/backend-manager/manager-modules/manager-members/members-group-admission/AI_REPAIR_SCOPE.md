# AI Repair Scope & Boundary Contract: members-group-admission

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-group-admission/**`
- Read-only references: frontend `url_config.ts` / `api.ts` / `ApiSchema.ts`, `src/core/event-registry.constants.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, applied migration `1796600000026`, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`7/7`, `offlineTestable: true`):
- `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource`.

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.MEMBERS_DIRECTORY.CREATED` (`line 161`)
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` (`line 172`)
- `ADMIN.LOCKERS_MATRIX.UPDATED` (`line 158`)
- `FINANCE.PAYMENT.CREATED` (`line 223`)

## 4. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit28.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/unit/manager-members-group-admission.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/unit/manager-members-group-admission-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
