# superadmin-libraries / libraries-profile-configuration — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-libraries`
- **Sub-Module:** `libraries-profile-configuration`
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
- `@/backend-superadmin/superadmin-core/superadmin-core.module.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/http/filters/core-api-exception.filter.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`
- `@/core/identity/repositories/core-identity-self-profile.repository.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-libraries-profile-configuration-command.controller.ts`, `superadmin-libraries-profile-configuration-query.controller.ts`
- **Services (3):** `superadmin-libraries-profile-configuration-authorization.service.ts`, `superadmin-libraries-profile-configuration-library-profile-query.service.ts`, `superadmin-libraries-profile-configuration-library-profile-update.service.ts`
- **Repositories (1):** `superadmin-libraries-profile-configuration-read.repository.ts`
- **Entities (0):** None
- **DTOs (3):** `superadmin-libraries-profile-configuration-command-response.dto.ts`, `superadmin-libraries-profile-configuration-library-profile-response.dto.ts`, `superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts`
