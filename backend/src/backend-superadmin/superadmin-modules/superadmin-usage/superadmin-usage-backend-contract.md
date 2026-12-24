# Superadmin superadmin-usage Domain Contract Index

## usage-overview
- Contract file: `usage-overview/usage-overview-backend-contract.md`
- Routes: `GET /api/v1/superadmin/usage/overview`, `GET /api/v1/superadmin/usage/overview/summary`, `GET /api/v1/superadmin/usage/overview/libraries/:libraryId`, `GET /api/v1/superadmin/usage/overview/:libraryId`
- Source of truth: live PostgreSQL counts (`branches`, `admin_members`, `admin_staff`, `admin_seats`, `admin_lockers`, `role_user_assignments` admins) joined with `superadmin_saas_subscriptions` & `superadmin_saas_plans`.
- Emitted events: none
