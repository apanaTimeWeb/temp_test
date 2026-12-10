# superadmin-backup / backup-operations — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-backup`
- **Sub-Module:** `backup-operations`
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
- **Controllers (2):** `superadmin-backup-operations-command.controller.ts`, `superadmin-backup-operations-query.controller.ts`
- **Services (9):** `superadmin-backup-operations-authorization.service.ts`, `superadmin-backup-operations-backup-schedules-query.service.ts`, `superadmin-backup-operations-execution-authorization.service.ts`, `superadmin-backup-operations-full-platform-backup.service.ts`, `superadmin-backup-operations-orchestrator.service.ts`, `superadmin-backup-operations-schedule-create.service.ts`, `superadmin-backup-operations-schedule-toggle.service.ts`, `superadmin-backup-operations-schedule-update.service.ts`, `superadmin-backup-operations.service.ts`
- **Repositories (5):** `superadmin-backup-operations-read.repository.ts`, `superadmin-backup-operations-search.repository.ts`, `superadmin-backup-operations-store.repository.ts`, `superadmin-backup-operations-tenant-snapshot-read.repository.ts`, `superadmin-backup-operations-write.repository.ts`
- **Entities (3):** `superadmin-backup-operations-backup-execution.entity.ts`, `superadmin-backup-operations-backup-schedule.entity.ts`, `superadmin-backup-operations-backup-snapshot.entity.ts`
- **DTOs (7):** `superadmin-backup-operations-backup-schedules-response.dto.ts`, `superadmin-backup-operations-command-response.dto.ts`, `superadmin-backup-operations-filter.dto.ts`, `superadmin-backup-operations-full-platform-backup-request.dto.ts`, `superadmin-backup-operations-schedule-create-request.dto.ts`, `superadmin-backup-operations-schedule-toggle-request.dto.ts`, `superadmin-backup-operations-schedule-update-request.dto.ts`
