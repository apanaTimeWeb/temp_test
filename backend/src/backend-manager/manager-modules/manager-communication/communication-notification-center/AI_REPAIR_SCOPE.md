# AI Repair Scope & Boundary Contract: communication-notification-center

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center/**`
- Strictly prohibited from importing sibling sub-modules (`communication-complaints`, `communication-whatsapp-logs`, `communication-whatsapp-templates`).

## 2. Consumed Core Contracts (7 / 7 Budget)
- Declared in `contracts/required-core-contracts.json`:
  1. `JwtAuthGuard`
  2. `RolesGuard`
  3. `Roles` / `ManagerRole`
  4. `ManagerTenantId` / `ManagerTenantContext`
  5. `IdempotencyInterceptor`
  6. `PaginationQueryDto`
  7. `buildPaginationMeta`
- Emitted registered events (`src/core/event-registry.constants.ts`):
  - `COMMUNICATION.NOTIFICATION.CREATED`
  - `COMMUNICATION.NOTIFICATION.READ`
  - `COMMUNICATION.NOTIFICATION.ALL_READ`
  - `COMMUNICATION.NOTIFICATION.DISMISSED`

## 3. Verification Commands
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/unit/manager-communication-notification-center.spec.ts`
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/unit/manager-communication-notification-center-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- TypeScript check: `npx tsc --noEmit` (or scoped unit `tsconfig.json`)
