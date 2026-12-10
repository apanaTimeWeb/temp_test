# superadmin-import / import-migration — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-import`
- **Sub-Module:** `import-migration`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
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
- **Controllers (2):** `superadmin-import-migration-command.controller.ts`, `superadmin-import-migration-query.controller.ts`
- **Services (10):** `superadmin-import-migration-authorization.service.ts`, `superadmin-import-migration-batch-commit.service.ts`, `superadmin-import-migration-batch-list-query.service.ts`, `superadmin-import-migration-batch-rollback.service.ts`, `superadmin-import-migration-error-csv-download-query.service.ts`, `superadmin-import-migration-execution-authorization.service.ts`, `superadmin-import-migration-import-overview-query.service.ts`, `superadmin-import-migration-orchestrator.service.ts`, `superadmin-import-migration-preflight-validation.service.ts`, `superadmin-import-migration.service.ts`
- **Repositories (5):** `superadmin-import-migration-read.repository.ts`, `superadmin-import-migration-search.repository.ts`, `superadmin-import-migration-store.repository.ts`, `superadmin-import-migration-tenant-batch-read.repository.ts`, `superadmin-import-migration-write.repository.ts`
- **Entities (3):** `superadmin-import-migration-import-batch.entity.ts`, `superadmin-import-migration-import-preflight.entity.ts`, `superadmin-import-migration-import-validation-issue.entity.ts`
- **DTOs (8):** `superadmin-import-migration-batch-commit-request.dto.ts`, `superadmin-import-migration-batch-list-response.dto.ts`, `superadmin-import-migration-batch-rollback-request.dto.ts`, `superadmin-import-migration-command-response.dto.ts`, `superadmin-import-migration-error-csv-download-response.dto.ts`, `superadmin-import-migration-filter.dto.ts`, `superadmin-import-migration-import-overview-response.dto.ts`, `superadmin-import-migration-preflight-validation-request.dto.ts`
