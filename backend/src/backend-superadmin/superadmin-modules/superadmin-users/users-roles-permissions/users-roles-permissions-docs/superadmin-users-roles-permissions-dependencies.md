# superadmin-users / users-roles-permissions — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-users`
- **Sub-Module:** `users-roles-permissions`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:net`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-authorization-grant-read.repository.js`
- `@/core/authorization/repositories/core-authorization-role-description-write.repository.js`
- `@/core/authorization/repositories/core-authorization-role-read.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-users-roles-permissions-command.controller.ts`, `superadmin-users-roles-permissions-query.controller.ts`
- **Services (7):** `superadmin-users-roles-permissions-authorization.service.ts`, `superadmin-users-roles-permissions-permission-matrix-query.service.ts`, `superadmin-users-roles-permissions-role-create.service.ts`, `superadmin-users-roles-permissions-role-list-query.service.ts`, `superadmin-users-roles-permissions-role-update.service.ts`, `superadmin-users-roles-permissions-user-security-audit.service.ts`, `superadmin-users-roles-permissions-user-security-controls.service.ts`
- **Repositories (3):** `superadmin-users-roles-permissions-read.repository.ts`, `superadmin-users-roles-permissions-search.repository.ts`, `superadmin-users-roles-permissions-write.repository.ts`
- **Entities (0):** None
- **DTOs (8):** `superadmin-users-roles-permissions-command-response.dto.ts`, `superadmin-users-roles-permissions-filter.dto.ts`, `superadmin-users-roles-permissions-permission-matrix-response.dto.ts`, `superadmin-users-roles-permissions-role-create-request.dto.ts`, `superadmin-users-roles-permissions-role-list-response.dto.ts`, `superadmin-users-roles-permissions-role-update-request.dto.ts`, `superadmin-users-roles-permissions-user-security-audit-request.dto.ts`, `superadmin-users-roles-permissions-user-security-controls-request.dto.ts`
