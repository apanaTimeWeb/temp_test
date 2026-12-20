# AI Repair Scope & Boundary Contract: members-id-card-generator

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator/**`
- Read-only references: frontend `url_config.ts` / `api.ts`, `src/core/event-registry.constants.ts`, `backend/database-architecture/data-architecture-registry.json`, `manager-core/**`.
- Forbidden: editing sibling sub-modules, frontend files, `package.json`, `src/core/**`, `manager-core/**`, applied migration `1796600000027`, or running destructive DB operations.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json` (`7/7`, `offlineTestable: true`):
- `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource`.

## 3. Registered Events
No `MEMBER.ID_CARD.*` events are currently registered in `src/core/event-registry.constants.ts`. Mutations record atomic redacted `public.audit_logs` without inventing unregistered events.

## 4. Verification Commands
- Typecheck: `npx tsc --noEmit -p <scratch>/tsconfig.unit29.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/unit/manager-members-id-card-generator.spec.ts`
- Live PG read-only integration: `node --env-file=.env --test src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-tests/unit/manager-members-id-card-generator-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
