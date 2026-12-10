# superadmin-settings / settings-branding — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-settings`
- **Sub-Module:** `settings-branding`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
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
- **Controllers (2):** `superadmin-settings-branding-command.controller.ts`, `superadmin-settings-branding-query.controller.ts`
- **Services (4):** `superadmin-settings-branding-authorization.service.ts`, `superadmin-settings-branding-branding-settings-query.service.ts`, `superadmin-settings-branding-branding-update.service.ts`, `superadmin-settings-branding.service.ts`
- **Repositories (2):** `superadmin-settings-branding-read.repository.ts`, `superadmin-settings-branding-write.repository.ts`
- **Entities (2):** `superadmin-settings-branding-branding-setting.entity.ts`, `superadmin-settings-branding-branding-settings.entity.ts`
- **DTOs (3):** `superadmin-settings-branding-branding-settings-response.dto.ts`, `superadmin-settings-branding-branding-update-request.dto.ts`, `superadmin-settings-branding-command-response.dto.ts`
