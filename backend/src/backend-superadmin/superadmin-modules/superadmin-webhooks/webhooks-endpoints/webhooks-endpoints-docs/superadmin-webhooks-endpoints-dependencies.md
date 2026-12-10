# superadmin-webhooks / webhooks-endpoints — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-webhooks`
- **Sub-Module:** `webhooks-endpoints`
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
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/core/entities/base-master.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-webhooks-endpoints-command.controller.ts`, `superadmin-webhooks-endpoints-query.controller.ts`
- **Services (8):** `superadmin-webhooks-endpoints-authorization.service.ts`, `superadmin-webhooks-endpoints-endpoint-create.service.ts`, `superadmin-webhooks-endpoints-endpoint-delete.service.ts`, `superadmin-webhooks-endpoints-endpoint-test-ping.service.ts`, `superadmin-webhooks-endpoints-execution-authorization.service.ts`, `superadmin-webhooks-endpoints-orchestrator.service.ts`, `superadmin-webhooks-endpoints-webhook-endpoint-list-query.service.ts`, `superadmin-webhooks-endpoints.service.ts`
- **Repositories (3):** `superadmin-webhooks-endpoints-read.repository.ts`, `superadmin-webhooks-endpoints-search.repository.ts`, `superadmin-webhooks-endpoints-write.repository.ts`
- **Entities (1):** `superadmin-webhooks-endpoints-webhook-endpoint.entity.ts`
- **DTOs (6):** `superadmin-webhooks-endpoints-command-response.dto.ts`, `superadmin-webhooks-endpoints-endpoint-create-request.dto.ts`, `superadmin-webhooks-endpoints-endpoint-delete-request.dto.ts`, `superadmin-webhooks-endpoints-endpoint-test-ping-request.dto.ts`, `superadmin-webhooks-endpoints-filter.dto.ts`, `superadmin-webhooks-endpoints-webhook-endpoint-list-response.dto.ts`
