# users-security-accounts contract draft

Frontend route: `app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx`

Evidence: components/SuperadminUsersRolesPermissionsPageClient.tsx:20-39,133-156

API adapter source inventory: app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api.ts

Relevant client functions: None independently established.

Distinct user_security tab and security-account table. Lock, reset, MFA, revoke and temporary permissions are UI requirements only; server authority not verified.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
