# superadmin-plans / plans-promotions — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-plans`
- **Sub-Module:** `plans-promotions`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:crypto`
- `node:fs`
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
- `@/core/database/database-policy.js`
- `@/core/entities/base-master.entity.js`
- `@/core/entities/immutable-base.entity.js`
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
- **Controllers (2):** `superadmin-plans-promotions-command.controller.ts`, `superadmin-plans-promotions-query.controller.ts`
- **Services (10):** `superadmin-plans-promotions-activation.service.ts`, `superadmin-plans-promotions-authorization.service.ts`, `superadmin-plans-promotions-invoice-quote.service.ts`, `superadmin-plans-promotions-promotion-create.service.ts`, `superadmin-plans-promotions-promotion-list-query.service.ts`, `superadmin-plans-promotions-promotion-update.service.ts`, `superadmin-plans-promotions-query-activation.service.ts`, `superadmin-plans-promotions-quote.service.ts`, `superadmin-plans-promotions-read.service.ts`, `superadmin-plans-promotions-write.service.ts`
- **Repositories (5):** `superadmin-plans-promotions-quote-evidence.repository.ts`, `superadmin-plans-promotions-read.repository.ts`, `superadmin-plans-promotions-redemption-reference.repository.ts`, `superadmin-plans-promotions-search.repository.ts`, `superadmin-plans-promotions-write.repository.ts`
- **Entities (2):** `superadmin-plans-promotions-promotion-redemption.entity.ts`, `superadmin-plans-promotions-promotion.entity.ts`
- **DTOs (5):** `superadmin-plans-promotions-command-response.dto.ts`, `superadmin-plans-promotions-filter.dto.ts`, `superadmin-plans-promotions-promotion-create-request.dto.ts`, `superadmin-plans-promotions-promotion-list-response.dto.ts`, `superadmin-plans-promotions-promotion-update-request.dto.ts`
