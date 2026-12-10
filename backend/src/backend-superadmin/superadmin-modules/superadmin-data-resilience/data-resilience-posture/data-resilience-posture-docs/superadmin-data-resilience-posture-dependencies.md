# superadmin-data-resilience / data-resilience-posture — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-data-resilience`
- **Sub-Module:** `data-resilience-posture`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:crypto`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-data-resilience-command.controller.ts`, `superadmin-data-resilience.controller.ts`
- **Services (1):** `superadmin-data-resilience.service.ts`
- **Repositories (1):** `superadmin-data-resilience.repository.ts`
- **Entities (0):** None
- **DTOs (0):** None
