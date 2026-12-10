# superadmin-notifications / notifications-usage — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-notifications`
- **Sub-Module:** `notifications-usage`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:test`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-notifications-usage.controller.ts`
- **Services (3):** `superadmin-notifications-usage-notification-usage-query.service.ts`, `superadmin-notifications-usage-query.service.ts`, `superadmin-notifications-usage.service.ts`
- **Repositories (1):** `superadmin-notifications-usage.repository.ts`
- **Entities (0):** None
- **DTOs (2):** `superadmin-notifications-usage-notification-usage-response.dto.ts`, `superadmin-notifications-usage-projection-response.dto.ts`
