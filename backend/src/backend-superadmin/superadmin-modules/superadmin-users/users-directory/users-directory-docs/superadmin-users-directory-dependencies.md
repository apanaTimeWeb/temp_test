# superadmin-users / users-directory — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-users`
- **Sub-Module:** `users-directory`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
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
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/identity/repositories/core-identity-account-read.repository.js`
- `@/core/identity/repositories/core-identity-admin-profile-write.repository.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-users-directory-command.controller.ts`, `superadmin-users-directory-query.controller.ts`
- **Services (7):** `superadmin-users-directory-authorization.service.ts`, `superadmin-users-directory-bulk-whatsapp-dispatch.service.ts`, `superadmin-users-directory-role-assignments-query.service.ts`, `superadmin-users-directory-user-create.service.ts`, `superadmin-users-directory-user-detail-query.service.ts`, `superadmin-users-directory-user-directory-query.service.ts`, `superadmin-users-directory-user-update.service.ts`
- **Repositories (2):** `superadmin-users-directory-read.repository.ts`, `superadmin-users-directory-search.repository.ts`
- **Entities (0):** None
- **DTOs (7):** `superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.ts`, `superadmin-users-directory-command-response.dto.ts`, `superadmin-users-directory-filter.dto.ts`, `superadmin-users-directory-user-create-request.dto.ts`, `superadmin-users-directory-user-detail-response.dto.ts`, `superadmin-users-directory-user-directory-response.dto.ts`, `superadmin-users-directory-user-update-request.dto.ts`
