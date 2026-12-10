# superadmin-notifications / notifications-templates — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-notifications`
- **Sub-Module:** `notifications-templates`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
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
- **Controllers (2):** `superadmin-notifications-templates-command.controller.ts`, `superadmin-notifications-templates-query.controller.ts`
- **Services (4):** `superadmin-notifications-templates-query.service.ts`, `superadmin-notifications-templates-template-list-query.service.ts`, `superadmin-notifications-templates-template-update.service.ts`, `superadmin-notifications-templates.service.ts`
- **Repositories (1):** `superadmin-notifications-templates.repository.ts`
- **Entities (2):** `superadmin-notifications-templates-notification-template-channel.entity.ts`, `superadmin-notifications-templates-notification-template.entity.ts`
- **DTOs (3):** `superadmin-notifications-templates-projection-response.dto.ts`, `superadmin-notifications-templates-template-list-response.dto.ts`, `superadmin-notifications-templates-template-update-request.dto.ts`
