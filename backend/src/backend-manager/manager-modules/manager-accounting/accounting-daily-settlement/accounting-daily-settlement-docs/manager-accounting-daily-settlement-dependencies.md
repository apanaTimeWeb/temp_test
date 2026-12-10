# manager-accounting / accounting-daily-settlement — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-manager` | **Domain:** `manager-accounting` | **Sub-Module:** `accounting-daily-settlement`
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
- **Controllers (2):** `manager-accounting-daily-settlement-command.controller.ts`, `manager-accounting-daily-settlement-query.controller.ts`
- **Services (1):** `manager-accounting-daily-settlement.service.ts`
- **Repositories (2):** `manager-accounting-daily-settlement-base.repository.ts`, `manager-accounting-daily-settlement.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `manager-accounting-daily-settlement.dto.ts`
