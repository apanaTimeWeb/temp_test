# Superadmin users-roles-permissions Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (users-directory, users-security-accounts) from users-roles-permissions.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: users-roles-permissions can no longer be compiled/repaired in isolation and a change in a sibling silently alters users-roles-permissions behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-users/common/`, `superadmin-users/shared/` or loose business files at the superadmin-users root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call superadmin-users-roles-permissions-read.repository.ts from controllers such as SuperadminUsersRolesPermissionsCommandController; only services of users-roles-permissions may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside users-roles-permissions's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never remove or rename the permission checks `superadmin.users.roles.view`, `superadmin.users.roles.create`, `superadmin.users.roles.update` in SuperadminUsersRolesPermissionsRoleCreateService.**
   Consequence: Endpoints would become reachable by any authenticated superadmin-scope token regardless of the granular permission.
   Rule: 83
