# AI Repair Scope & Boundary Contract: communication-whatsapp-logs

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/**`
- Strictly prohibited from importing sibling sub-modules (`communication-complaints`, `communication-notification-center`, `communication-whatsapp-templates`).

## 2. Consumed Core Contracts (7 / 7 Budget)
1. `JwtAuthGuard`
2. `RolesGuard`
3. `Roles` / `ManagerRole`
4. `ManagerTenantId` / `ManagerTenantContext`
5. `IdempotencyInterceptor`
6. `PaginationQueryDto`
7. `buildPaginationMeta`

Emitted registered event (`src/core/event-registry.constants.ts`):
- `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`

## 3. Verification Commands
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/unit/manager-communication-whatsapp-logs.spec.ts`
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/unit/manager-communication-whatsapp-logs-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- TypeScript check: `npx tsc --noEmit` (or scoped unit `tsconfig.json`)
