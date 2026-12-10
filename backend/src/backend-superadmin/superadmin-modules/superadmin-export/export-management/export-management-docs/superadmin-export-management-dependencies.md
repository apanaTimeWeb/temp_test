# superadmin-export / export-management — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-export`
- **Sub-Module:** `export-management`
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
- **Controllers (2):** `superadmin-export-management-command.controller.ts`, `superadmin-export-management-query.controller.ts`
- **Services (11):** `superadmin-export-management-archive-download-query.service.ts`, `superadmin-export-management-authorization.service.ts`, `superadmin-export-management-branch-lookup-query.service.ts`, `superadmin-export-management-execution-authorization.service.ts`, `superadmin-export-management-export-cancel.service.ts`, `superadmin-export-management-export-jobs-query.service.ts`, `superadmin-export-management-export-overview-query.service.ts`, `superadmin-export-management-export-trigger.service.ts`, `superadmin-export-management-orchestrator.service.ts`, `superadmin-export-management-tenant-lookup-query.service.ts`, `superadmin-export-management.service.ts`
- **Repositories (4):** `superadmin-export-management-read.repository.ts`, `superadmin-export-management-search.repository.ts`, `superadmin-export-management-store.repository.ts`, `superadmin-export-management-write.repository.ts`
- **Entities (1):** `superadmin-export-management-export-job.entity.ts`
- **DTOs (9):** `superadmin-export-management-archive-download-response.dto.ts`, `superadmin-export-management-branch-lookup-response.dto.ts`, `superadmin-export-management-command-response.dto.ts`, `superadmin-export-management-export-cancel-request.dto.ts`, `superadmin-export-management-export-jobs-response.dto.ts`, `superadmin-export-management-export-overview-response.dto.ts`, `superadmin-export-management-export-trigger-request.dto.ts`, `superadmin-export-management-filter.dto.ts`, `superadmin-export-management-tenant-lookup-response.dto.ts`
