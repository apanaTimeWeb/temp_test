# superadmin-notifications / notifications-overview-dispatch — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-notifications`
- **Sub-Module:** `notifications-overview-dispatch`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:fs`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/core/entities/base-master.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-notifications-overview-dispatch-command.controller.ts`, `superadmin-notifications-overview-dispatch-query.controller.ts`
- **Services (6):** `superadmin-notifications-overview-dispatch-authorization.service.ts`, `superadmin-notifications-overview-dispatch-execution-authorization.service.ts`, `superadmin-notifications-overview-dispatch-notification-dispatch.service.ts`, `superadmin-notifications-overview-dispatch-orchestrator.service.ts`, `superadmin-notifications-overview-dispatch-target-accounts-query.service.ts`, `superadmin-notifications-overview-dispatch.service.ts`
- **Repositories (3):** `superadmin-notifications-overview-dispatch-read.repository.ts`, `superadmin-notifications-overview-dispatch-search.repository.ts`, `superadmin-notifications-overview-dispatch-write.repository.ts`
- **Entities (2):** `superadmin-notifications-overview-dispatch-notification-recipient.entity.ts`, `superadmin-notifications-overview-dispatch-notification.entity.ts`
- **DTOs (4):** `superadmin-notifications-overview-dispatch-command-response.dto.ts`, `superadmin-notifications-overview-dispatch-filter.dto.ts`, `superadmin-notifications-overview-dispatch-notification-dispatch-request.dto.ts`, `superadmin-notifications-overview-dispatch-target-accounts-response.dto.ts`
