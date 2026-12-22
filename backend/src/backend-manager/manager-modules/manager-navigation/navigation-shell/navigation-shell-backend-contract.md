# Backend API Contract: navigation-shell

Base prefix: `/api/v1/manager/navigation`
Auth: `JwtAuthGuard`, `RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`)

| Method | Path | Idempotency-Key | Response `data` |
|---|---|---|---|
| `GET` | `/notifications?branchId?` | No | `ManagerNavigationNotificationItem[]` (max 20 recent) |
| `PATCH` | `/notifications/:id/read` | Required | `{ id: string }` |
| `POST` | `/notifications/clear-all?branchId?` | Required | `{ cleared: boolean; updatedCount: number }` |
| `GET` | `/profile` | No | `ManagerNavigationProfileData` |
