# admin-staff / staff-attendance — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-admin` | **Domain:** `admin-staff` | **Sub-Module:** `staff-attendance`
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
- **Controllers (2):** `admin-staff-attendance-command.controller.ts`, `admin-staff-attendance-query.controller.ts`
- **Services (1):** `admin-staff-attendance.service.ts`
- **Repositories (2):** `admin-staff-attendance-base.repository.ts`, `admin-staff-attendance.repository.ts`
- **Entities (3):** `admin-staff-attendance-leave-request.entity.ts`, `admin-staff-attendance-record.entity.ts`, `admin-staff-attendance-roster-slot.entity.ts`
- **DTOs (2):** `admin-staff-attendance-extra.dto.ts`, `admin-staff-attendance.dto.ts`
