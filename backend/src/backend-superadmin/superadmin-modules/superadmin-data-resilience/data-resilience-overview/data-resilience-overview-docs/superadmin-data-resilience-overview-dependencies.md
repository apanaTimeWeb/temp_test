# superadmin-data-resilience / data-resilience-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-data-resilience`
- **Sub-Module:** `data-resilience-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:fs`
- `node:path`
- `node:test`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-data-resilience-overview-command.controller.ts`, `superadmin-data-resilience-overview-query.controller.ts`
- **Services (7):** `superadmin-data-resilience-overview-activity-query.service.ts`, `superadmin-data-resilience-overview-authorization.service.ts`, `superadmin-data-resilience-overview-quick-backup-request.service.ts`, `superadmin-data-resilience-overview-recovery-objectives-query.service.ts`, `superadmin-data-resilience-overview-resilience-metrics-query.service.ts`, `superadmin-data-resilience-overview-sandbox-drill-request.service.ts`, `superadmin-data-resilience-overview-storage-query.service.ts`
- **Repositories (2):** `superadmin-data-resilience-overview-analytics.repository.ts`, `superadmin-data-resilience-overview-read.repository.ts`
- **Entities (0):** None
- **DTOs (7):** `superadmin-data-resilience-overview-activity-response.dto.ts`, `superadmin-data-resilience-overview-command-response.dto.ts`, `superadmin-data-resilience-overview-quick-backup-request-request.dto.ts`, `superadmin-data-resilience-overview-recovery-objectives-response.dto.ts`, `superadmin-data-resilience-overview-resilience-metrics-response.dto.ts`, `superadmin-data-resilience-overview-sandbox-drill-request-request.dto.ts`, `superadmin-data-resilience-overview-storage-response.dto.ts`
