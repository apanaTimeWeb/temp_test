# superadmin-dashboard / dashboard-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-dashboard`
- **Sub-Module:** `dashboard-overview`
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
- **Controllers (2):** `superadmin-dashboard-overview-query.controller.ts`, `superadmin-dashboard-overview.controller.ts`
- **Services (5):** `superadmin-dashboard-overview-authorization.service.ts`, `superadmin-dashboard-overview-dashboard-detail-query.service.ts`, `superadmin-dashboard-overview-library-summary-query.service.ts`, `superadmin-dashboard-overview-platform-metrics-query.service.ts`, `superadmin-dashboard-overview.service.ts`
- **Repositories (2):** `superadmin-dashboard-overview-analytics.repository.ts`, `superadmin-dashboard-overview-read.repository.ts`
- **Entities (0):** None
- **DTOs (3):** `superadmin-dashboard-overview-dashboard-detail-response.dto.ts`, `superadmin-dashboard-overview-library-summary-response.dto.ts`, `superadmin-dashboard-overview-platform-metrics-response.dto.ts`
