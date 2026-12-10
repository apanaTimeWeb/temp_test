# superadmin-communication / communication-notices — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-communication`
- **Sub-Module:** `communication-notices`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:fs`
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
- `@/core/entities/base-master.entity.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-communication-notices-command.controller.ts`, `superadmin-communication-notices-query.controller.ts`
- **Services (11):** `superadmin-communication-notices-authorization.service.ts`, `superadmin-communication-notices-command.service.ts`, `superadmin-communication-notices-execution-authorization.service.ts`, `superadmin-communication-notices-notice-broadcast.service.ts`, `superadmin-communication-notices-notice-create.service.ts`, `superadmin-communication-notices-notice-delete.service.ts`, `superadmin-communication-notices-notice-detail-query.service.ts`, `superadmin-communication-notices-notice-list-query.service.ts`, `superadmin-communication-notices-notice-update.service.ts`, `superadmin-communication-notices-query.service.ts`, `superadmin-communication-notices.service.ts`
- **Repositories (5):** `superadmin-communication-notices-overview.repository.ts`, `superadmin-communication-notices-read.repository.ts`, `superadmin-communication-notices-search.repository.ts`, `superadmin-communication-notices-transaction.repository.ts`, `superadmin-communication-notices-write.repository.ts`
- **Entities (2):** `superadmin-communication-notices-notice-audience.entity.ts`, `superadmin-communication-notices-notice.entity.ts`
- **DTOs (8):** `superadmin-communication-notices-command-response.dto.ts`, `superadmin-communication-notices-filter.dto.ts`, `superadmin-communication-notices-notice-broadcast-request.dto.ts`, `superadmin-communication-notices-notice-create-request.dto.ts`, `superadmin-communication-notices-notice-delete-request.dto.ts`, `superadmin-communication-notices-notice-detail-response.dto.ts`, `superadmin-communication-notices-notice-list-response.dto.ts`, `superadmin-communication-notices-notice-update-request.dto.ts`
