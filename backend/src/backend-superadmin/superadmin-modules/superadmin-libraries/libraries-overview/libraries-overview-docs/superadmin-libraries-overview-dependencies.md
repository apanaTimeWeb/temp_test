# superadmin-libraries / libraries-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-libraries`
- **Sub-Module:** `libraries-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:net`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-library-pending-role-assignment.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/http/filters/core-api-exception.filter.js`
- `@/core/http/services/core-platform-request.service.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/domain/core-idempotency-response.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`
- `@/core/identity/guards/core-platform-jwt.guard.js`
- `@/core/identity/repositories/core-identity-library-invitation.repository.js`
- `@/core/identity/repositories/core-identity-pending-user.repository.js`
- `@/core/tenant-registry/repositories/core-library-draft.repository.js`
- `@/core/tenant-registry/repositories/core-library-organization.repository.js`
- `@/core/types/api-response.types.js`
- `@/core/utils/pagination.utils.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-libraries-overview-command.controller.ts`, `superadmin-libraries-overview-query.controller.ts`
- **Services (11):** `superadmin-libraries-overview-account-create.service.ts`, `superadmin-libraries-overview-authorization.service.ts`, `superadmin-libraries-overview-branch-add.service.ts`, `superadmin-libraries-overview-branch-manager-assignment.service.ts`, `superadmin-libraries-overview-impersonation.service.ts`, `superadmin-libraries-overview-library-create.service.ts`, `superadmin-libraries-overview-library-detail-query.service.ts`, `superadmin-libraries-overview-library-directory-query.service.ts`, `superadmin-libraries-overview-library-update.service.ts`, `superadmin-libraries-overview-manager-module-update.service.ts`, `superadmin-libraries-overview-orchestrator.service.ts`
- **Repositories (4):** `superadmin-libraries-overview-enriched-directory.repository.ts`, `superadmin-libraries-overview-read.repository.ts`, `superadmin-libraries-overview-search.repository.ts`, `superadmin-libraries-overview-settings.repository.ts`
- **Entities (0):** None
- **DTOs (11):** `superadmin-libraries-overview-account-create-request.dto.ts`, `superadmin-libraries-overview-branch-add-request.dto.ts`, `superadmin-libraries-overview-branch-manager-assignment-request.dto.ts`, `superadmin-libraries-overview-command-response.dto.ts`, `superadmin-libraries-overview-filter.dto.ts`, `superadmin-libraries-overview-impersonation-request.dto.ts`, `superadmin-libraries-overview-library-create-request.dto.ts`, `superadmin-libraries-overview-library-detail-response.dto.ts`, `superadmin-libraries-overview-library-directory-response.dto.ts`, `superadmin-libraries-overview-library-update-request.dto.ts`, `superadmin-libraries-overview-manager-module-update-request.dto.ts`
