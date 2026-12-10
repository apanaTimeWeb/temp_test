# superadmin-integrations / integrations-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-integrations`
- **Sub-Module:** `integrations-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:fs`
- `node:path`
- `node:test`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-integrations-overview-query.controller.ts`, `superadmin-integrations-overview.controller.ts`
- **Services (4):** `superadmin-integrations-overview-api-guard-probe.service.ts`, `superadmin-integrations-overview-authorization.service.ts`, `superadmin-integrations-overview-integration-summary-query.service.ts`, `superadmin-integrations-overview.service.ts`
- **Repositories (2):** `superadmin-integrations-overview-analytics.repository.ts`, `superadmin-integrations-overview-read.repository.ts`
- **Entities (0):** None
- **DTOs (2):** `superadmin-integrations-overview-api-guard-probe-request.dto.ts`, `superadmin-integrations-overview-integration-summary-response.dto.ts`
