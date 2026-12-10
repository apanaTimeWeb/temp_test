# superadmin-integrations / integrations-logs — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-integrations`
- **Sub-Module:** `integrations-logs`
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

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-integrations-logs-query.controller.ts`, `superadmin-integrations-logs.controller.ts`
- **Services (3):** `superadmin-integrations-logs-authorization.service.ts`, `superadmin-integrations-logs-integration-log-list-query.service.ts`, `superadmin-integrations-logs.service.ts`
- **Repositories (3):** `superadmin-integrations-logs-read.repository.ts`, `superadmin-integrations-logs-search.repository.ts`, `superadmin-integrations-logs-store.repository.ts`
- **Entities (0):** None
- **DTOs (2):** `superadmin-integrations-logs-filter.dto.ts`, `superadmin-integrations-logs-integration-log-list-response.dto.ts`
