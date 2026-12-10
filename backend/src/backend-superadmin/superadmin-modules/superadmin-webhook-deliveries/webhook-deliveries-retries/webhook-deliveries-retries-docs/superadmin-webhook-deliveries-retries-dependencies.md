# superadmin-webhook-deliveries / webhook-deliveries-retries — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-webhook-deliveries`
- **Sub-Module:** `webhook-deliveries-retries`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:test`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/core/entities/base-master.entity.js`
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-webhook-deliveries-retries-command.controller.ts`, `superadmin-webhook-deliveries-retries-query.controller.ts`
- **Services (4):** `superadmin-webhook-deliveries-retries-delivery-retry.service.ts`, `superadmin-webhook-deliveries-retries-query.service.ts`, `superadmin-webhook-deliveries-retries-webhook-retry-list-query.service.ts`, `superadmin-webhook-deliveries-retries.service.ts`
- **Repositories (1):** `superadmin-webhook-deliveries-retries.repository.ts`
- **Entities (2):** `superadmin-webhook-deliveries-retries-webhook-delivery-attempt.entity.ts`, `superadmin-webhook-deliveries-retries-webhook-delivery.entity.ts`
- **DTOs (3):** `superadmin-webhook-deliveries-retries-delivery-retry-request.dto.ts`, `superadmin-webhook-deliveries-retries-projection-response.dto.ts`, `superadmin-webhook-deliveries-retries-webhook-retry-list-response.dto.ts`
