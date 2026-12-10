# superadmin-integration-entitlements / integration-entitlements-plan-access — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-integration-entitlements`
- **Sub-Module:** `integration-entitlements-plan-access`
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
- **Controllers (2):** `superadmin-integration-entitlements-plan-access-command.controller.ts`, `superadmin-integration-entitlements-plan-access-query.controller.ts`
- **Services (4):** `superadmin-integration-entitlements-plan-access-authorization.service.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-list-query.service.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-update.service.ts`, `superadmin-integration-entitlements-plan-access.service.ts`
- **Repositories (2):** `superadmin-integration-entitlements-plan-access-read.repository.ts`, `superadmin-integration-entitlements-plan-access-write.repository.ts`
- **Entities (2):** `superadmin-integration-entitlements-plan-access-entitlement.entity.ts`, `superadmin-integration-entitlements-plan-access-plan-provider-entitlement.entity.ts`
- **DTOs (3):** `superadmin-integration-entitlements-plan-access-command-response.dto.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-list-response.dto.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-update-request.dto.ts`
