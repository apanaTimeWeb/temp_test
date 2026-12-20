# Manager seats-history Frozen API & Event Contract

Base path: `/api/v1/manager/seats/history` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (1/1)

### 1. `GET /api/v1/manager/seats/history`
- **Handler**: `ManagerSeatsHistoryQueryController.listHistory` -> `ManagerSeatsHistoryService.listHistory()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_SEATS_READ`
- **Query DTO**: `ManagerSeatsHistoryQueryDto` (`branchId?`, `seatId?`, `memberId?` UUID, `status?` in `ACTIVE|COMPLETED|RELEASED|ALL`, `search?` <=80, `reason?` <=120, `page?`, `limit?` max 100, `format?` in `json|rag`)
- **Behavior**: Branch-scoped (`403` cross-branch, `404` missing branch), branch-scoped joins (`s`, `m`, `sh`), explicit `::public.manager_seat_allocation_history_status_enum` cast, `ORDER BY h.occupied_from DESC, h.created_at DESC, h.id DESC`, `buildPaginationMeta` (`totalPages = 0` empty), `?format=rag` preserves canonical envelope and strips PII (`studentName`, `smartId`, `libraryId`, secrets).

## Emitted & Consumed Events
None (strictly read-only submodule).
