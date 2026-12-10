# superadmin-subscriptions / subscriptions-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-subscriptions`
- **Sub-Module:** `subscriptions-overview`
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
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/core/audit/repositories/core-audit-append.repository.js`
- `@/core/authorization/repositories/core-platform-permission-evidence.repository.js`
- `@/core/authorization/services/core-platform-command-policy.service.js`
- `@/core/database/database-policy.js`
- `@/core/entities/base-master.entity.js`
- `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js`
- `@/core/idempotency/domain/core-idempotency-request.domain.js`
- `@/core/idempotency/repositories/core-idempotency-transaction.repository.js`
- `@/core/idempotency/services/core-idempotency-command.service.js`
- `@/core/idempotency/services/core-idempotency-redis-lease.service.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-subscriptions-overview-command.controller.ts`, `superadmin-subscriptions-overview-query.controller.ts`
- **Services (8):** `superadmin-subscriptions-overview-authorization.service.ts`, `superadmin-subscriptions-overview-orchestrator.service.ts`, `superadmin-subscriptions-overview-subscription-action.service.ts`, `superadmin-subscriptions-overview-subscription-create.service.ts`, `superadmin-subscriptions-overview-subscription-history.service.ts`, `superadmin-subscriptions-overview-subscription-list-query.service.ts`, `superadmin-subscriptions-overview-subscription-summary-query.service.ts`, `superadmin-subscriptions-overview-subscription-update.service.ts`
- **Repositories (5):** `superadmin-subscriptions-overview-plan-reference.repository.ts`, `superadmin-subscriptions-overview-read.repository.ts`, `superadmin-subscriptions-overview-search.repository.ts`, `superadmin-subscriptions-overview-transaction.repository.ts`, `superadmin-subscriptions-overview-write.repository.ts`
- **Entities (1):** `superadmin-subscriptions-overview-subscription.entity.ts`
- **DTOs (8):** `superadmin-subscriptions-overview-command-response.dto.ts`, `superadmin-subscriptions-overview-filter.dto.ts`, `superadmin-subscriptions-overview-subscription-action-request.dto.ts`, `superadmin-subscriptions-overview-subscription-create-request.dto.ts`, `superadmin-subscriptions-overview-subscription-history-request.dto.ts`, `superadmin-subscriptions-overview-subscription-list-response.dto.ts`, `superadmin-subscriptions-overview-subscription-summary-response.dto.ts`, `superadmin-subscriptions-overview-subscription-update-request.dto.ts`
