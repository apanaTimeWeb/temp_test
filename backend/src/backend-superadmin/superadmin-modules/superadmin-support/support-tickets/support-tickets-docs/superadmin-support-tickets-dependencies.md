# superadmin-support / support-tickets — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-support`
- **Sub-Module:** `support-tickets`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:fs`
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
- **Controllers (2):** `superadmin-support-tickets-command.controller.ts`, `superadmin-support-tickets-query.controller.ts`
- **Services (11):** `superadmin-support-tickets-authorization.service.ts`, `superadmin-support-tickets-orchestrator.service.ts`, `superadmin-support-tickets-support-access-grant.service.ts`, `superadmin-support-tickets-support-access-revoke.service.ts`, `superadmin-support-tickets-ticket-create.service.ts`, `superadmin-support-tickets-ticket-detail-query.service.ts`, `superadmin-support-tickets-ticket-escalate.service.ts`, `superadmin-support-tickets-ticket-list-query.service.ts`, `superadmin-support-tickets-ticket-reopen.service.ts`, `superadmin-support-tickets-ticket-resolve.service.ts`, `superadmin-support-tickets.service.ts`
- **Repositories (3):** `superadmin-support-tickets-read.repository.ts`, `superadmin-support-tickets-search.repository.ts`, `superadmin-support-tickets-write.repository.ts`
- **Entities (4):** `superadmin-support-tickets-support-ticket-attachment.entity.ts`, `superadmin-support-tickets-support-ticket-escalation.entity.ts`, `superadmin-support-tickets-support-ticket-message.entity.ts`, `superadmin-support-tickets-support-ticket.entity.ts`
- **DTOs (10):** `superadmin-support-tickets-command-response.dto.ts`, `superadmin-support-tickets-filter.dto.ts`, `superadmin-support-tickets-support-access-grant-request.dto.ts`, `superadmin-support-tickets-support-access-revoke-request.dto.ts`, `superadmin-support-tickets-ticket-create-request.dto.ts`, `superadmin-support-tickets-ticket-detail-response.dto.ts`, `superadmin-support-tickets-ticket-escalate-request.dto.ts`, `superadmin-support-tickets-ticket-list-response.dto.ts`, `superadmin-support-tickets-ticket-reopen-request.dto.ts`, `superadmin-support-tickets-ticket-resolve-request.dto.ts`
