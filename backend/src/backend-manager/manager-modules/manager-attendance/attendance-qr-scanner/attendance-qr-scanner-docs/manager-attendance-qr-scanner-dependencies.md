# manager-attendance / attendance-qr-scanner — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-manager` | **Domain:** `manager-attendance` | **Sub-Module:** `attendance-qr-scanner`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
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
- **Controllers (2):** `manager-attendance-qr-scanner-command.controller.ts`, `manager-attendance-qr-scanner-query.controller.ts`
- **Services (1):** `manager-attendance-qr-scanner.service.ts`
- **Repositories (2):** `manager-attendance-qr-scanner-base.repository.ts`, `manager-attendance-qr-scanner.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `manager-attendance-qr-scanner.dto.ts`
