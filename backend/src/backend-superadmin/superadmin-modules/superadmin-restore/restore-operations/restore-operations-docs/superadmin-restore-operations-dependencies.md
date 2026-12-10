# superadmin-restore / restore-operations — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-restore`
- **Sub-Module:** `restore-operations`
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
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-restore-operations-command.controller.ts`, `superadmin-restore-operations-query.controller.ts`
- **Services (10):** `superadmin-restore-operations-authorization.service.ts`, `superadmin-restore-operations-backup-snapshots-query.service.ts`, `superadmin-restore-operations-drill-history-query.service.ts`, `superadmin-restore-operations-execution-authorization.service.ts`, `superadmin-restore-operations-orchestrator.service.ts`, `superadmin-restore-operations-restore-execute.service.ts`, `superadmin-restore-operations-restore-overview-query.service.ts`, `superadmin-restore-operations-sandbox-drill.service.ts`, `superadmin-restore-operations-snapshot-checksum-verify.service.ts`, `superadmin-restore-operations.service.ts`
- **Repositories (5):** `superadmin-restore-operations-read.repository.ts`, `superadmin-restore-operations-search.repository.ts`, `superadmin-restore-operations-store.repository.ts`, `superadmin-restore-operations-tenant-execution-read.repository.ts`, `superadmin-restore-operations-write.repository.ts`
- **Entities (2):** `superadmin-restore-operations-restore-drill.entity.ts`, `superadmin-restore-operations-restore-execution.entity.ts`
- **DTOs (8):** `superadmin-restore-operations-backup-snapshots-response.dto.ts`, `superadmin-restore-operations-command-response.dto.ts`, `superadmin-restore-operations-drill-history-response.dto.ts`, `superadmin-restore-operations-filter.dto.ts`, `superadmin-restore-operations-restore-execute-request.dto.ts`, `superadmin-restore-operations-restore-overview-response.dto.ts`, `superadmin-restore-operations-sandbox-drill-request.dto.ts`, `superadmin-restore-operations-snapshot-checksum-verify-request.dto.ts`
