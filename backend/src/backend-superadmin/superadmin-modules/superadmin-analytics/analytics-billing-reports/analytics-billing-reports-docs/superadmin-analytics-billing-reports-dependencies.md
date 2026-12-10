# superadmin-analytics / analytics-billing-reports — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-analytics`
- **Sub-Module:** `analytics-billing-reports`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`

## 4. Internal Layer Inventory
- **Controllers (3):** `superadmin-analytics-billing-reports-command.controller.ts`, `superadmin-analytics-billing-reports-query.controller.ts`, `superadmin-analytics-billing-reports.controller.ts`
- **Services (5):** `superadmin-analytics-billing-reports-authorization.service.ts`, `superadmin-analytics-billing-reports-billing-report-export.service.ts`, `superadmin-analytics-billing-reports-billing-report-overview-query.service.ts`, `superadmin-analytics-billing-reports-execution-authorization.service.ts`, `superadmin-analytics-billing-reports.service.ts`
- **Repositories (3):** `superadmin-analytics-billing-reports-analytics.repository.ts`, `superadmin-analytics-billing-reports-read.repository.ts`, `superadmin-analytics-billing-reports-search.repository.ts`
- **Entities (0):** None
- **DTOs (4):** `superadmin-analytics-billing-reports-billing-report-export-request.dto.ts`, `superadmin-analytics-billing-reports-billing-report-overview-response.dto.ts`, `superadmin-analytics-billing-reports-command-response.dto.ts`, `superadmin-analytics-billing-reports-filter.dto.ts`
