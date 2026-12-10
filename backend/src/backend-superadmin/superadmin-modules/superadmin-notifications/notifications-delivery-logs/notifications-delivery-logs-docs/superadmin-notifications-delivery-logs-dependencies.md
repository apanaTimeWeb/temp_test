# superadmin-notifications / notifications-delivery-logs — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-notifications`
- **Sub-Module:** `notifications-delivery-logs`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:fs`
- `node:test`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-notifications-delivery-logs.controller.ts`
- **Services (4):** `superadmin-notifications-delivery-logs-notification-list-query.service.ts`, `superadmin-notifications-delivery-logs-notification-retry.service.ts`, `superadmin-notifications-delivery-logs-query.service.ts`, `superadmin-notifications-delivery-logs.service.ts`
- **Repositories (1):** `superadmin-notifications-delivery-logs.repository.ts`
- **Entities (1):** `superadmin-notifications-delivery-logs-notification-delivery-attempt.entity.ts`
- **DTOs (3):** `superadmin-notifications-delivery-logs-notification-list-response.dto.ts`, `superadmin-notifications-delivery-logs-notification-retry-request.dto.ts`, `superadmin-notifications-delivery-logs-projection-response.dto.ts`
