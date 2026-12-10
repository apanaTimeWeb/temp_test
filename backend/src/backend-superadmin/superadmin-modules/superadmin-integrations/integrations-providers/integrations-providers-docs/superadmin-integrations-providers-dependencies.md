# superadmin-integrations / integrations-providers — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-integrations`
- **Sub-Module:** `integrations-providers`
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
- **Controllers (2):** `superadmin-integrations-providers-command.controller.ts`, `superadmin-integrations-providers-query.controller.ts`
- **Services (6):** `superadmin-integrations-providers-authorization.service.ts`, `superadmin-integrations-providers-provider-list-query.service.ts`, `superadmin-integrations-providers-provider-ping.service.ts`, `superadmin-integrations-providers-provider-toggle.service.ts`, `superadmin-integrations-providers-provider-update.service.ts`, `superadmin-integrations-providers.service.ts`
- **Repositories (3):** `superadmin-integrations-providers-read.repository.ts`, `superadmin-integrations-providers-search.repository.ts`, `superadmin-integrations-providers-write.repository.ts`
- **Entities (2):** `superadmin-integrations-providers-integration-provider.entity.ts`, `superadmin-integrations-providers-provider.entity.ts`
- **DTOs (6):** `superadmin-integrations-providers-command-response.dto.ts`, `superadmin-integrations-providers-filter.dto.ts`, `superadmin-integrations-providers-provider-list-response.dto.ts`, `superadmin-integrations-providers-provider-ping-request.dto.ts`, `superadmin-integrations-providers-provider-toggle-request.dto.ts`, `superadmin-integrations-providers-provider-update-request.dto.ts`
