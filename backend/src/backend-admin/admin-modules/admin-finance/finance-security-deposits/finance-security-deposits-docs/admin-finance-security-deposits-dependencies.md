# admin-finance / finance-security-deposits — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-admin` | **Domain:** `admin-finance` | **Sub-Module:** `finance-security-deposits`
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
- `@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js`
- `@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js`
- `@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js`
- `@/backend-admin/admin-core/admin-guards/admin-roles.guard.js`
- `@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js`
- `@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js`
- `@/core/dto/pagination-query.dto.js`
- `@/core/entities/base-branch-scoped.entity.js`
- `@/core/types/api-response.types.js`
- `@/core/utils/pagination.utils.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `admin-finance-security-deposits-command.controller.ts`, `admin-finance-security-deposits-query.controller.ts`
- **Services (1):** `admin-finance-security-deposits.service.ts`
- **Repositories (1):** `admin-finance-security-deposits.repository.ts`
- **Entities (1):** `admin-finance-security-deposits-deposit.entity.ts`
- **DTOs (1):** `admin-finance-security-deposits.dto.ts`
