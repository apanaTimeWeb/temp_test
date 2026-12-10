# manager-members / members-new-admission — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-manager` | **Domain:** `manager-members` | **Sub-Module:** `members-new-admission`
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
- **Controllers (2):** `manager-members-new-admission-command.controller.ts`, `manager-members-new-admission-query.controller.ts`
- **Services (1):** `manager-members-new-admission.service.ts`
- **Repositories (2):** `manager-members-new-admission-base.repository.ts`, `manager-members-new-admission.repository.ts`
- **Entities (0):** None
- **DTOs (3):** `manager-members-new-admission-base.dto.ts`, `manager-members-new-admission-extra.dto.ts`, `manager-members-new-admission.dto.ts`
