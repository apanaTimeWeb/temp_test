# superadmin-libraries / libraries-onboarding-setup — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-libraries`
- **Sub-Module:** `libraries-onboarding-setup`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:net`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-core.module.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/database/tenant-provisioning-composition.js`
- `@/core/database/tenant-provisioning-recovery.worker.js`
- `@/core/database/typeorm-master-data-source.js`
- `@/core/entities/base-master.entity.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/http/filters/core-api-exception.filter.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`
- `@/core/tenant-registry/repositories/core-library-draft.repository.js`
- `@/core/tenant-registry/repositories/core-master-tenant-registry.repository.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-libraries-onboarding-setup-command.controller.ts`, `superadmin-libraries-onboarding-setup-query.controller.ts`
- **Services (5):** `superadmin-libraries-onboarding-setup-authorization.service.ts`, `superadmin-libraries-onboarding-setup-execution-authorization.service.ts`, `superadmin-libraries-onboarding-setup-onboarding-save.service.ts`, `superadmin-libraries-onboarding-setup-onboarding-state-query.service.ts`, `superadmin-libraries-onboarding-setup-orchestrator.service.ts`
- **Repositories (4):** `superadmin-libraries-onboarding-setup-handoff.repository.ts`, `superadmin-libraries-onboarding-setup-read.repository.ts`, `superadmin-libraries-onboarding-setup-state.repository.ts`, `superadmin-libraries-onboarding-setup-write.repository.ts`
- **Entities (1):** `superadmin-libraries-onboarding-setup-onboarding-state.entity.ts`
- **DTOs (3):** `superadmin-libraries-onboarding-setup-command-response.dto.ts`, `superadmin-libraries-onboarding-setup-onboarding-save-request.dto.ts`, `superadmin-libraries-onboarding-setup-onboarding-state-response.dto.ts`
