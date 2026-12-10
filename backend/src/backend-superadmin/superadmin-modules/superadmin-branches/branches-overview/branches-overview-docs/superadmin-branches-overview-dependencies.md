# superadmin-branches / branches-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-branches`
- **Sub-Module:** `branches-overview`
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
- `@/backend-superadmin/superadmin-core/superadmin-core.module.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/core/database/data-source-router.js`
- `@/core/database/database-policy.js`
- `@/core/database/tenant-context.js`
- `@/core/database/tenant-read-transaction.js`
- `@/core/database/tenant-registry.js`
- `@/core/database/tenant-schema-migration-runner.js`
- `@/core/entities/base-branch-scoped.entity.js`
- `@/core/entities/base-tenant.entity.js`
- `@/core/http/filters/core-api-exception.filter.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-branches-overview-command.controller.ts`, `superadmin-branches-overview-query.controller.ts`
- **Services (23):** `superadmin-branches-overview-activity-report.service.ts`, `superadmin-branches-overview-admin-change.service.ts`, `superadmin-branches-overview-authorization.service.ts`, `superadmin-branches-overview-branch-activate.service.ts`, `superadmin-branches-overview-branch-close.service.ts`, `superadmin-branches-overview-branch-create.service.ts`, `superadmin-branches-overview-branch-deactivate.service.ts`, `superadmin-branches-overview-branch-detail-query.service.ts`, `superadmin-branches-overview-branch-directory-query.service.ts`, `superadmin-branches-overview-branch-export.service.ts`, `superadmin-branches-overview-branch-report.service.ts`, `superadmin-branches-overview-branch-restore.service.ts`, `superadmin-branches-overview-branch-status.service.ts`, `superadmin-branches-overview-branch-suspend.service.ts`, `superadmin-branches-overview-branch-update.service.ts`, `superadmin-branches-overview-close-safety.service.ts`, `superadmin-branches-overview-context-authority.service.ts`, `superadmin-branches-overview-directory-read.service.ts`, `superadmin-branches-overview-library-lookup-query.service.ts`, `superadmin-branches-overview-manager-transfer.service.ts`, `superadmin-branches-overview-orchestrator.service.ts`, `superadmin-branches-overview-plan-change.service.ts`, `superadmin-branches-overview-read-composition.service.ts`
- **Repositories (5):** `superadmin-branches-overview-conditional-write.repository.ts`, `superadmin-branches-overview-directory-read.repository.ts`, `superadmin-branches-overview-read.repository.ts`, `superadmin-branches-overview-runtime.repository.ts`, `superadmin-branches-overview-search.repository.ts`
- **Entities (2):** `superadmin-branches-overview-branch.entity.ts`, `superadmin-branches-overview-manager-assignment.entity.ts`
- **DTOs (20):** `superadmin-branches-overview-activity-report-request.dto.ts`, `superadmin-branches-overview-admin-change-request.dto.ts`, `superadmin-branches-overview-branch-activate-request.dto.ts`, `superadmin-branches-overview-branch-close-request.dto.ts`, `superadmin-branches-overview-branch-create-request.dto.ts`, `superadmin-branches-overview-branch-deactivate-request.dto.ts`, `superadmin-branches-overview-branch-detail-response.dto.ts`, `superadmin-branches-overview-branch-directory-response.dto.ts`, `superadmin-branches-overview-branch-export-request.dto.ts`, `superadmin-branches-overview-branch-report-request.dto.ts`, `superadmin-branches-overview-branch-restore-request.dto.ts`, `superadmin-branches-overview-branch-status-request.dto.ts`, `superadmin-branches-overview-branch-suspend-request.dto.ts`, `superadmin-branches-overview-branch-update-request.dto.ts`, `superadmin-branches-overview-close-safety-request.dto.ts`, `superadmin-branches-overview-command-response.dto.ts`, `superadmin-branches-overview-filter.dto.ts`, `superadmin-branches-overview-library-lookup-response.dto.ts`, `superadmin-branches-overview-manager-transfer-request.dto.ts`, `superadmin-branches-overview-plan-change-request.dto.ts`
