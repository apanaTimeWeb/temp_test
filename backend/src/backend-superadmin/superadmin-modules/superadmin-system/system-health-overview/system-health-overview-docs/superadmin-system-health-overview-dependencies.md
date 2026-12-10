# superadmin-system / system-health-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-system`
- **Sub-Module:** `system-health-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/config`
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
- **Controllers (2):** `superadmin-system-health-overview-query.controller.ts`, `superadmin-system-health-overview.controller.ts`
- **Services (11):** `superadmin-system-health-overview-authorization.service.ts`, `superadmin-system-health-overview-database-health-query.service.ts`, `superadmin-system-health-overview-diagnostic-execution.service.ts`, `superadmin-system-health-overview-health-export.service.ts`, `superadmin-system-health-overview-health-overview-query.service.ts`, `superadmin-system-health-overview-queue-health-query.service.ts`, `superadmin-system-health-overview-release-health-query.service.ts`, `superadmin-system-health-overview-security-health-query.service.ts`, `superadmin-system-health-overview-server-health-query.service.ts`, `superadmin-system-health-overview-service-restart.service.ts`, `superadmin-system-health-overview.service.ts`
- **Repositories (2):** `superadmin-system-health-overview-analytics.repository.ts`, `superadmin-system-health-overview-read.repository.ts`
- **Entities (0):** None
- **DTOs (9):** `superadmin-system-health-overview-database-health-response.dto.ts`, `superadmin-system-health-overview-diagnostic-execution-request.dto.ts`, `superadmin-system-health-overview-health-export-request.dto.ts`, `superadmin-system-health-overview-health-overview-response.dto.ts`, `superadmin-system-health-overview-queue-health-response.dto.ts`, `superadmin-system-health-overview-release-health-response.dto.ts`, `superadmin-system-health-overview-security-health-response.dto.ts`, `superadmin-system-health-overview-server-health-response.dto.ts`, `superadmin-system-health-overview-service-restart-request.dto.ts`
