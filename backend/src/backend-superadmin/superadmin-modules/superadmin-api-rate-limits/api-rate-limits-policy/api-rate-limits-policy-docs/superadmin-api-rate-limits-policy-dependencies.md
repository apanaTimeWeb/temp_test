# superadmin-api-rate-limits / api-rate-limits-policy — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-api-rate-limits`
- **Sub-Module:** `api-rate-limits-policy`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:fs`
- `node:net`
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
- **Controllers (2):** `superadmin-api-rate-limits-policy-command.controller.ts`, `superadmin-api-rate-limits-policy-query.controller.ts`
- **Services (4):** `superadmin-api-rate-limits-policy-query.service.ts`, `superadmin-api-rate-limits-policy-rate-limit-policy-query.service.ts`, `superadmin-api-rate-limits-policy-rate-limit-update.service.ts`, `superadmin-api-rate-limits-policy.service.ts`
- **Repositories (1):** `superadmin-api-rate-limits-policy.repository.ts`
- **Entities (1):** `superadmin-api-rate-limits-policy-api-rate-limit-policy.entity.ts`
- **DTOs (3):** `superadmin-api-rate-limits-policy-projection-response.dto.ts`, `superadmin-api-rate-limits-policy-rate-limit-policy-response.dto.ts`, `superadmin-api-rate-limits-policy-rate-limit-update-request.dto.ts`
