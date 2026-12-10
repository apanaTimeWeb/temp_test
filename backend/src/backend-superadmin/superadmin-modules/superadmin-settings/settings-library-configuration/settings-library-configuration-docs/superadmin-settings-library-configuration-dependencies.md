# superadmin-settings / settings-library-configuration — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-settings`
- **Sub-Module:** `settings-library-configuration`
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
- **Controllers (2):** `superadmin-settings-library-configuration-command.controller.ts`, `superadmin-settings-library-configuration-query.controller.ts`
- **Services (4):** `superadmin-settings-library-configuration-authorization.service.ts`, `superadmin-settings-library-configuration-library-configuration-query.service.ts`, `superadmin-settings-library-configuration-library-configuration-update.service.ts`, `superadmin-settings-library-configuration.service.ts`
- **Repositories (2):** `superadmin-settings-library-configuration-read.repository.ts`, `superadmin-settings-library-configuration-write.repository.ts`
- **Entities (2):** `superadmin-settings-library-configuration-library-configuration-default.entity.ts`, `superadmin-settings-library-configuration-library-configuration.entity.ts`
- **DTOs (3):** `superadmin-settings-library-configuration-command-response.dto.ts`, `superadmin-settings-library-configuration-library-configuration-response.dto.ts`, `superadmin-settings-library-configuration-library-configuration-update-request.dto.ts`
