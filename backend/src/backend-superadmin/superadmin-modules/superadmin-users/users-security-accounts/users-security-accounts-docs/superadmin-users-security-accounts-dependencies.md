# superadmin-users / users-security-accounts — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-users`
- **Sub-Module:** `users-security-accounts`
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
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/identity/repositories/core-identity-account-read.repository.js`
- `@/core/identity/repositories/core-identity-security-history.repository.js`
- `@/core/identity/repositories/core-identity-session-revoke.repository.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-users-security-accounts.controller.ts`
- **Services (4):** `superadmin-users-security-accounts-governance.service.ts`, `superadmin-users-security-accounts-history-query.service.ts`, `superadmin-users-security-accounts-query.service.ts`, `superadmin-users-security-accounts-session-revoke.service.ts`
- **Repositories (1):** `superadmin-users-security-accounts-governance.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `superadmin-users-security-accounts-projection-response.dto.ts`
