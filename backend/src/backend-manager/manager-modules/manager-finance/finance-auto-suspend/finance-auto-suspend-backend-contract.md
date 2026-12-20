# Manager finance-auto-suspend Frozen API & Event Contract

Base path: `/api/v1/manager/finance/auto-suspend` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (4 Routes)
### 1. `GET /api/v1/manager/finance/auto-suspend`
- **Query**: `branchId?` (UUID), `status?` (`ACTIVE|EXPIRED|SUSPENDED|BLOCKED|PENDING`), `search?` (`<=100`), `page?`, `limit?` (`1..100`), `format?` (`json|rag`)
- **Response**: `ApiSuccess<{ items, config }>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection stripping PII keys).

### 2. `GET /api/v1/manager/finance/auto-suspend/export-csv`
- **Response**: `ApiSuccess<{ filename, csv, count }>` (bounded multi-page up to `1000` rows, formula-safe CSV, tenant business date filename).

### 3. `POST /api/v1/manager/finance/auto-suspend/:id/suspend`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Body**: `{ reason? (<=500) }` (sanitized & recorded in `audit_logs` + outbox payload)
- **Response**: `200 OK` `ApiSuccess<ManagerFinanceAutoSuspendItemDomain>` (`FOR UPDATE`, cross-branch `403`, releases seat using `'FREE'::public.admin_seats_status_enum` + `'RELEASED'::public.manager_seat_allocation_history_status_enum` when branch rule enabled). Emits `FINANCE.AUTO_SUSPEND.EXECUTED`.

### 4. `POST /api/v1/manager/finance/auto-suspend/:id/reinstate`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Body**: `{ reason? (<=500) }`
- **Response**: `200 OK` `ApiSuccess<ManagerFinanceAutoSuspendItemDomain>` (`FOR UPDATE`, cross-branch `403`, records previous `dueFeeMinor` in `audit_logs`). Emits `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `FINANCE.AUTO_SUSPEND.EXECUTED`
- `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`
