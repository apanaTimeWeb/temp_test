# users-roles-permissions contract draft

Frontend route: `app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api.ts

Relevant client functions: fetchSuperadminUsersRoles, createSuperadminUserRole, updateSuperadminUserRole.

Roles matrix owns existing role API adapter; account-security tab now represented independently.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
