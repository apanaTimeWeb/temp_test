# superadmin-analytics / analytics-platform-reports — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-analytics`
- **Sub-Module:** `analytics-platform-reports`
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
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`

## 4. Internal Layer Inventory
- **Controllers (3):** `superadmin-analytics-platform-reports-command.controller.ts`, `superadmin-analytics-platform-reports-query.controller.ts`, `superadmin-analytics-platform-reports.controller.ts`
- **Services (5):** `superadmin-analytics-platform-reports-authorization.service.ts`, `superadmin-analytics-platform-reports-execution-authorization.service.ts`, `superadmin-analytics-platform-reports-platform-report-export.service.ts`, `superadmin-analytics-platform-reports-platform-report-overview-query.service.ts`, `superadmin-analytics-platform-reports.service.ts`
- **Repositories (3):** `superadmin-analytics-platform-reports-analytics.repository.ts`, `superadmin-analytics-platform-reports-read.repository.ts`, `superadmin-analytics-platform-reports-search.repository.ts`
- **Entities (0):** None
- **DTOs (4):** `superadmin-analytics-platform-reports-command-response.dto.ts`, `superadmin-analytics-platform-reports-filter.dto.ts`, `superadmin-analytics-platform-reports-platform-report-export-request.dto.ts`, `superadmin-analytics-platform-reports-platform-report-overview-response.dto.ts`
