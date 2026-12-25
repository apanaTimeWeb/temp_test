# Admin shifts-gap Frozen API & Event Contract

Base path: `/api/v1/admin/shifts/gap` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:shifts-gap')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (1 read-only route)
1. `GET /api/v1/admin/shifts/gap` — `getShiftGaps` (optional `x-library-id`, `branchId`, `page`, `limit`, `?format=json|rag` envelope-preserving RAG projection; computes `vacantSeats = max(0, capacity - occupiedSeats)` and `occupancyPercent` clamped `[0, 100]` using `m.status = 'ACTIVE'::public.admin_members_status_enum`, ordered `s.start_time ASC, s.id ASC`).

## Emitted / Consumed Events
None (read-only analytics submodule).
