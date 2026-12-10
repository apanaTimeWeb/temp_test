# superadmin-api-access / api-access-keys — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-api-access`
- **Sub-Module:** `api-access-keys`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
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
- **Controllers (2):** `superadmin-api-access-keys-command.controller.ts`, `superadmin-api-access-keys-query.controller.ts`
- **Services (7):** `superadmin-api-access-keys-api-key-create.service.ts`, `superadmin-api-access-keys-api-key-list-query.service.ts`, `superadmin-api-access-keys-api-key-revoke.service.ts`, `superadmin-api-access-keys-api-key-rotate.service.ts`, `superadmin-api-access-keys-authorization.service.ts`, `superadmin-api-access-keys-orchestrator.service.ts`, `superadmin-api-access-keys.service.ts`
- **Repositories (3):** `superadmin-api-access-keys-read.repository.ts`, `superadmin-api-access-keys-search.repository.ts`, `superadmin-api-access-keys-write.repository.ts`
- **Entities (1):** `superadmin-api-access-keys-api-key.entity.ts`
- **DTOs (6):** `superadmin-api-access-keys-api-key-create-request.dto.ts`, `superadmin-api-access-keys-api-key-list-response.dto.ts`, `superadmin-api-access-keys-api-key-revoke-request.dto.ts`, `superadmin-api-access-keys-api-key-rotate-request.dto.ts`, `superadmin-api-access-keys-command-response.dto.ts`, `superadmin-api-access-keys-filter.dto.ts`
