# manager-settings / settings-security — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-manager` | **Domain:** `manager-settings` | **Sub-Module:** `settings-security`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `class-transformer`
- `class-validator`
- `node:crypto`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js`
- `@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js`
- `@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js`
- `@/backend-manager/manager-core/manager-guards/manager-roles.guard.js`
- `@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js`
- `@/core/dto/pagination-query.dto.js`
- `@/core/types/api-response.types.js`
- `@/core/utils/pagination.utils.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `manager-settings-security-command.controller.ts`, `manager-settings-security-query.controller.ts`
- **Services (1):** `manager-settings-security.service.ts`
- **Repositories (1):** `manager-settings-security.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `manager-settings-security.dto.ts`
