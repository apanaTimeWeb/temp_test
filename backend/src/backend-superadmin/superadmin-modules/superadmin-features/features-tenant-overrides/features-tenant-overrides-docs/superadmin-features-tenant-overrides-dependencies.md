# superadmin-features / features-tenant-overrides — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-features`
- **Sub-Module:** `features-tenant-overrides`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js`
- `@/core/entities/base-master.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-features-tenant-overrides-command.controller.ts`, `superadmin-features-tenant-overrides-query.controller.ts`
- **Services (7):** `superadmin-features-tenant-overrides-branch-override-delete.service.ts`, `superadmin-features-tenant-overrides-branch-override-save.service.ts`, `superadmin-features-tenant-overrides-query.service.ts`, `superadmin-features-tenant-overrides-tenant-lookup-query.service.ts`, `superadmin-features-tenant-overrides-tenant-override-delete.service.ts`, `superadmin-features-tenant-overrides-tenant-override-save.service.ts`, `superadmin-features-tenant-overrides-tenant-overrides-query.service.ts`
- **Repositories (1):** `superadmin-features-tenant-overrides-search.repository.ts`
- **Entities (1):** `superadmin-features-tenant-overrides-tenant-feature-override.entity.ts`
- **DTOs (8):** `superadmin-features-tenant-overrides-branch-override-delete-request.dto.ts`, `superadmin-features-tenant-overrides-branch-override-save-request.dto.ts`, `superadmin-features-tenant-overrides-projection-response.dto.ts`, `superadmin-features-tenant-overrides-save-request.dto.ts`, `superadmin-features-tenant-overrides-tenant-lookup-response.dto.ts`, `superadmin-features-tenant-overrides-tenant-override-delete-request.dto.ts`, `superadmin-features-tenant-overrides-tenant-override-save-request.dto.ts`, `superadmin-features-tenant-overrides-tenant-overrides-response.dto.ts`
