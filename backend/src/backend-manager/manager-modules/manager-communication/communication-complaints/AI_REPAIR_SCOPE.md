# AI Repair Scope & Boundary Contract: communication-complaints

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-communication/communication-complaints/**`
- Do NOT edit `backend-admin/`, `src/core/`, `manager-core/`, or frontend files.

## 2. Consumed Core Contracts (Budget 7/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `IdempotencyInterceptor`
6. `EventPublisher`
7. `AuditLogger`

## 3. Registered Outbox Events
- `COMMUNICATION.COMPLAINT.SUBMITTED` (`src/core/event-registry.constants.ts:207`)
- `COMMUNICATION.COMPLAINT.STATUS_UPDATED` (`src/core/event-registry.constants.ts:206`)

## 4. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit10.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/unit/manager-communication-complaints.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/unit/manager-communication-complaints-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `complaints-tests/fixtures/manager-communication-complaints-mock-scenarios.ts`
