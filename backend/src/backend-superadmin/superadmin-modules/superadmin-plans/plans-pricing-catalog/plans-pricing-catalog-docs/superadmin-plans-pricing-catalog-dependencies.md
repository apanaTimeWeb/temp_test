# superadmin-plans / plans-pricing-catalog — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-plans`
- **Sub-Module:** `plans-pricing-catalog`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:crypto`
- `node:net`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/core/audit/domain/core-audit-projection.domain.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/entities/base-master.entity.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/http/filters/core-api-exception.filter.js`
- `@/core/http/services/core-api-error.service.js`
- `@/core/http/services/core-platform-request.service.js`
- `@/core/idempotency/domain/core-idempotency-response.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`
- `@/core/identity/guards/core-platform-jwt.guard.js`
- `@/core/types/api-response.types.js`
- `@/core/types/pagination.types.js`
- `@/core/utils/pagination.utils.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-plans-pricing-catalog-command.controller.ts`, `superadmin-plans-pricing-catalog-query.controller.ts`
- **Services (9):** `superadmin-plans-pricing-catalog-activation.service.ts`, `superadmin-plans-pricing-catalog-authorization.service.ts`, `superadmin-plans-pricing-catalog-plan-create.service.ts`, `superadmin-plans-pricing-catalog-plan-list-query.service.ts`, `superadmin-plans-pricing-catalog-plan-update.service.ts`, `superadmin-plans-pricing-catalog-pricing-catalog-query.service.ts`, `superadmin-plans-pricing-catalog-query-activation.service.ts`, `superadmin-plans-pricing-catalog-read.service.ts`, `superadmin-plans-pricing-catalog-write.service.ts`
- **Repositories (3):** `superadmin-plans-pricing-catalog-read.repository.ts`, `superadmin-plans-pricing-catalog-search.repository.ts`, `superadmin-plans-pricing-catalog-write.repository.ts`
- **Entities (1):** `superadmin-plans-pricing-catalog-pricing-plan.entity.ts`
- **DTOs (6):** `superadmin-plans-pricing-catalog-command-response.dto.ts`, `superadmin-plans-pricing-catalog-filter.dto.ts`, `superadmin-plans-pricing-catalog-list-response.dto.ts`, `superadmin-plans-pricing-catalog-plan-create-request.dto.ts`, `superadmin-plans-pricing-catalog-plan-update-request.dto.ts`, `superadmin-plans-pricing-catalog-pricing-catalog-response.dto.ts`
