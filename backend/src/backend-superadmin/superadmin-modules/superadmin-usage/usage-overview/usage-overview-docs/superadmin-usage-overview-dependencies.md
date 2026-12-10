# superadmin-usage / usage-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-usage`
- **Sub-Module:** `usage-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-usage-overview-query.controller.ts`
- **Services (5):** `superadmin-usage-overview-authorization.service.ts`, `superadmin-usage-overview-library-usage-detail-query.service.ts`, `superadmin-usage-overview-read.service.ts`, `superadmin-usage-overview-system-usage-summary-query.service.ts`, `superadmin-usage-overview-usage-list-query.service.ts`
- **Repositories (4):** `superadmin-usage-overview-analytics.repository.ts`, `superadmin-usage-overview-plan-limit-read.repository.ts`, `superadmin-usage-overview-read.repository.ts`, `superadmin-usage-overview-search.repository.ts`
- **Entities (0):** None
- **DTOs (4):** `superadmin-usage-overview-filter.dto.ts`, `superadmin-usage-overview-library-usage-detail-response.dto.ts`, `superadmin-usage-overview-system-usage-summary-response.dto.ts`, `superadmin-usage-overview-usage-list-response.dto.ts`
